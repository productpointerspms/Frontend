"use client";

import { useEffect, useRef } from "react";
import type { VoiceState } from "./CandidateVoice";

// After Kome stops talking, this much silence counts as "nothing said yet".
// The first silence prompts Kome to check in; the second moves on (spec 4.6).
const SILENCE_MS = 12000;

export type KomeClock = {
  phase: "introduction" | "category" | "finishing" | "ended";
  category: { number: number; id: string; name: string } | null;
  categoryDeadline: string | null;
  secondsRemaining: number;
  // Total assessment time left (spec 3.2): this category plus later ones.
  interviewSecondsRemaining: number;
  serverTime: string;
};

type Handlers = {
  microphone?: string;
  speaker?: string;
  // Opens the voice session. The backend builds Kome's instructions from the
  // interview's own state, so a reconnect resumes the active category.
  connect: (sdp: string, signal: AbortSignal) => Promise<{ sdp: string }>;
  // Relays one of Kome's function calls; the backend decides (spec 11.3).
  tool: (name: string, args: string) => Promise<{ output: unknown; state: KomeClock }>;
  // Sends finished transcript lines (spec 10.2). Resending an id is safe.
  transcript: (entries: { id?: string; speaker: "kome" | "candidate"; text: string }[]) => Promise<{ state: KomeClock }>;
  clock: (state: KomeClock) => void;
  speech: (text: string, done: boolean) => void;
  state: (state: VoiceState, message?: string) => void;
  // Kome said its closing words; the candidate now clicks End Interview.
  finished: () => void;
};

/**
 * Kome v2 voice session. Unlike the earlier CandidateVoice, this component
 * makes no interview decisions: every tool call and transcript line goes to the
 * backend, which owns the category clock. All backend calls run one at a time,
 * in the order the session produced them, so Kome's lines are labelled against
 * the right category.
 */
export function KomeVoice({ active, deadline, offsetMs, handlers }: {
  active: boolean;
  // The active category's deadline from the backend, and the browser's clock
  // offset from the server's, so expiry fires on server time.
  deadline: string | null;
  offsetMs: number;
  handlers: Handlers;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const latest = useRef(handlers);
  latest.current = handlers;
  const expiry = useRef<{ deadline: string | null; offsetMs: number }>({ deadline, offsetMs });
  expiry.current = { deadline, offsetMs };

  useEffect(() => {
    if (!active) return;
    const h = () => latest.current;
    const abort = new AbortController();
    let peer: RTCPeerConnection | undefined;
    let stream: MediaStream | undefined;
    let channel: RTCDataChannel | undefined;
    let silence: ReturnType<typeof setTimeout> | undefined;
    let expiryTimer: ReturnType<typeof setInterval> | undefined;
    const handledCalls = new Set<string>();
    let silences = 0;
    let ending = false;
    let opened = false;
    let komeSpeaking = false;
    let candidateSpeaking = false;
    let expiredFor: string | null = null;
    let respondAfterKome = false;
    let spoken = { response: "", text: "" };
    let queue = Promise.resolve();
    // Backend calls in session order. A failure ends this session (so Kome doesn't keep talking
    // behind the Reconnect prompt); reconnecting resumes from the backend's state.
    const enqueue = (job: () => Promise<void>) => {
      queue = queue.then(job).catch(() => {
        fail("Your interview could not reach the server. Reconnect to continue.");
      });
    };

    const send = (event: object) => {
      if (channel?.readyState === "open") channel.send(JSON.stringify(event));
    };
    const fail = (message: string) => {
      if (abort.signal.aborted) return;
      h().state("failed", message);
      stop();
    };
    const stop = () => {
      abort.abort();
      clearTimeout(silence);
      clearInterval(expiryTimer);
      peer?.close();
      stream?.getTracks().forEach(track => track.stop());
      if (audio.current) audio.current.srcObject = null;
    };
    const note = (text: string) =>
      send({ type: "conversation.item.create", item: { type: "message", role: "system", content: [{ type: "input_text", text }] } });
    const armSilence = () => {
      clearTimeout(silence);
      if (ending) return;
      silence = setTimeout(() => {
        silences += 1;
        note(silences === 1
          ? "The candidate has been silent since your last turn. Check once whether they are finished."
          : "The candidate is still silent. Treat their answer as incomplete and continue according to the time left.");
        send({ type: "response.create" });
      }, SILENCE_MS);
    };
    // Category time is up (spec 3.2). Tell Kome once per category, without
    // cutting either speaker off: wait for Kome to finish, and let the
    // candidate's turn end on its own.
    const checkExpiry = () => {
      const { deadline: due, offsetMs: offset } = expiry.current;
      if (!due || ending || expiredFor === due) return;
      if (Date.now() + offset < Date.parse(due)) return;
      expiredFor = due;
      note("The backend reports that the time for this category is up. Stop probing it now and call next_question.");
      if (komeSpeaking) respondAfterKome = true;
      else if (!candidateSpeaking) { clearTimeout(silence); send({ type: "response.create" }); }
    };
    const handleTool = (name: string, callId: string, args: string) => {
      enqueue(async () => {
        const result = await h().tool(name, args);
        h().clock(result.state);
        silences = 0;
        send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify(result.output) } });
        send({ type: "response.create" });
        const output = result.output as { ok?: boolean };
        if (name === "end_interview" && output.ok) {
          ending = true;
          clearTimeout(silence);
          // Stop listening, so further speech cannot start another reply, and
          // finish even if the closing words' playback event never arrives.
          stream?.getAudioTracks().forEach(track => { track.enabled = false; });
          setTimeout(() => { if (!abort.signal.aborted) { h().state("ended"); h().finished(); stop(); } }, 20000);
        }
      });
    };
    const saveLine = (id: string | undefined, speaker: "kome" | "candidate", text: string) => {
      if (!text.trim()) return;
      enqueue(async () => {
        const result = await h().transcript([{ id, speaker, text: text.trim().slice(0, 8000) }]);
        h().clock(result.state);
      });
    };

    (async () => {
      h().state("connecting");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { ...(h().microphone ? { deviceId: { exact: h().microphone } } : {}), echoCancellation: true, noiseSuppression: true },
        });
        if (abort.signal.aborted) { stream.getTracks().forEach(t => t.stop()); return; }
        // Muted until Kome finishes its opening, so echo cannot interrupt it.
        stream.getAudioTracks().forEach(track => { track.enabled = false; });
        peer = new RTCPeerConnection();
        stream.getAudioTracks().forEach(track => peer!.addTrack(track, stream!));
        peer.ontrack = async event => {
          const output = audio.current as (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }) | null;
          if (!output) return;
          if (h().speaker) await output.setSinkId?.(h().speaker!).catch(() => undefined);
          if (!abort.signal.aborted) output.srcObject = event.streams[0] || new MediaStream([event.track]);
        };
        peer.onconnectionstatechange = () => {
          if (peer?.connectionState === "failed") fail("The voice connection was lost. Reconnecting resumes from where you were.");
        };
        channel = peer.createDataChannel("oai-events");
        channel.onmessage = event => {
          if (abort.signal.aborted) return;
          const message = JSON.parse(event.data);
          switch (message.type) {
            case "response.output_audio_transcript.delta":
              if (typeof message.delta === "string") {
                if (message.response_id !== spoken.response) spoken = { response: message.response_id, text: "" };
                spoken.text += message.delta;
                h().speech(spoken.text, false);
              }
              break;
            case "response.output_audio_transcript.done": {
              const text = typeof message.transcript === "string" ? message.transcript : spoken.text;
              h().speech(text, true);
              saveLine(message.item_id, "kome", text);
              break;
            }
            case "output_audio_buffer.started":
              komeSpeaking = true;
              clearTimeout(silence);
              h().state("speaking");
              break;
            case "output_audio_buffer.stopped":
              komeSpeaking = false;
              if (ending) { h().state("ended"); h().finished(); stop(); return; }
              if (!opened) {
                opened = true;
                stream?.getAudioTracks().forEach(track => { track.enabled = true; });
              }
              if (respondAfterKome) { respondAfterKome = false; send({ type: "response.create" }); break; }
              h().state("listening");
              armSilence();
              break;
            case "input_audio_buffer.speech_started":
              candidateSpeaking = true;
              clearTimeout(silence);
              silences = 0;
              break;
            case "input_audio_buffer.speech_stopped":
              candidateSpeaking = false;
              break;
            case "conversation.item.input_audio_transcription.completed":
              if (typeof message.transcript === "string") saveLine(message.item_id, "candidate", message.transcript);
              break;
            case "response.output_item.done":
              // The finished item always carries the tool name and call id.
              if (message.item?.type === "function_call" && !handledCalls.has(message.item.call_id)) {
                handledCalls.add(message.item.call_id);
                handleTool(message.item.name, message.item.call_id, message.item.arguments || "{}");
              }
              break;
            case "error": {
              // Before the opening, any error means Kome can't start. After it, most errors are
              // rejected client events and harmless; a server error or an expired session is fatal.
              const err = (message.error ?? {}) as { type?: string; code?: string; message?: string };
              if (!opened) fail("The interviewer could not start. Check your connection and try again.");
              else if (err.type === "server_error" || err.code === "session_expired") {
                fail("The voice connection was interrupted. Reconnecting resumes from where you were.");
              } else console.warn("Kome voice error", err.code ?? err.type, err.message);
              break;
            }
          }
        };
        channel.onopen = () => send({ type: "response.create" });
        expiryTimer = setInterval(checkExpiry, 500);
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        const answer = await h().connect(offer.sdp!, abort.signal);
        await peer.setRemoteDescription({ type: "answer", sdp: answer.sdp });
      } catch (error) {
        fail(error instanceof Error && error.name === "NotAllowedError"
          ? "Microphone access is blocked. Allow it in your browser, then reconnect."
          : "The interviewer could not connect. Check your connection and try again.");
      }
    })();
    return stop;
  }, [active]);

  return <audio ref={audio} autoPlay />;
}
