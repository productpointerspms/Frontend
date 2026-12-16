"use client";

import { useEffect, useRef, type RefObject } from "react";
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
  transcript: (entries: { id?: string; categoryId?: string; speaker: "kome" | "candidate"; text: string }[]) => Promise<{ state: KomeClock }>;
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
export function KomeVoice({ active, clock, offsetMs, handlers, drain }: {
  active: boolean;
  // The active category's deadline from the backend, and the browser's clock
  // offset from the server's, so expiry fires on server time.
  clock: KomeClock | null;
  drain: RefObject<(() => Promise<void>) | null>;
  offsetMs: number;
  handlers: Handlers;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const latest = useRef(handlers);
  latest.current = handlers;
  const timing = useRef({ clock, offsetMs });
  timing.current = { clock, offsetMs };

  useEffect(() => {
    if (!active) return;
    const h = () => latest.current;
    const abort = new AbortController();
    let peer: RTCPeerConnection | undefined;
    let stream: MediaStream | undefined;
    let channel: RTCDataChannel | undefined;
    let silence: ReturnType<typeof setTimeout> | undefined;
    let replyTimer: ReturnType<typeof setTimeout> | undefined;
    let expiryTimer: ReturnType<typeof setInterval> | undefined;
    const utteranceCategories = new Map<string, string>();
    const handledCalls = new Set<string>();
    let silences = 0;
    let ending = false;
    let opened = false;
    let komeSpeaking = false;
    let candidateSpeaking = false;
    let expiredFor: string | null = null;
    let responseActive = false;
    let responseNeeded = false;
    let introducing = timing.current.clock?.phase === "introduction";
    let spoken = { response: "", text: "" };
    let queue = Promise.resolve();
    // Backend calls in session order. A failure ends this session (so Kome doesn't keep talking
    // behind the Reconnect prompt); reconnecting resumes from the backend's state.
    const enqueue = (job: () => Promise<void>) => {
      queue = queue.then(job).catch(() => {
        fail("Your interview could not reach the server. Reconnect to continue.");
      });
    };

    const unsaved = new Map<string, Parameters<Handlers["transcript"]>[0][number]>();
    drain.current = async () => {
      await queue;
      // A transport failure can interrupt the final write. Transcript IDs
      // make retrying it safe before the interview is sealed.
      for (const [id, entry] of unsaved) {
        await h().transcript([entry]);
        unsaved.delete(id);
      }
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
      clearTimeout(replyTimer);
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
    // A connected data channel can outlive an unresponsive interviewer.
    // Give the candidate a way to reconnect if a reply never reaches playback.
    const expectReply = () => {
      clearTimeout(replyTimer);
      replyTimer = setTimeout(() => h().state("failed", "Kome has stopped responding. Reconnect to resume, or end the interview to submit your recorded answers."), 20000);
    };
    const respondWhenQuiet = () => {
      if (abort.signal.aborted || !responseNeeded || responseActive || komeSpeaking || candidateSpeaking) return;
      responseNeeded = false;
      clearTimeout(silence);
      expectReply();
      send({ type: "response.create" });
    };
    // Clock transitions run independently of model tool calls. Queue them with
    // transcript writes so completed lines stay with the area they came from.
    const advance = (name: "next_question" | "category_timeout", id?: string) => {
      enqueue(async () => {
        const result = await h().tool(name, JSON.stringify(id ? { category_id: id } : {}));
        h().clock(result.state);
        const output = result.output as { status: string };
        if (output.status === "unchanged") { expiredFor = null; return; }
        if (output.status !== "category_started" && output.status !== "all_categories_done") return;
        silences = 0;
        note("The server has already advanced the interview. Follow its instruction now: " + JSON.stringify(output));
        responseNeeded = true;
        respondWhenQuiet();
      });
    };
    const checkExpiry = () => {
      const { clock, offsetMs } = timing.current;
      const due = clock?.categoryDeadline;
      if (!clock?.category || !due || ending || expiredFor === due) return;
      if (Date.now() + offsetMs < Date.parse(due)) return;
      expiredFor = due;
      advance("category_timeout", clock.category.id);
    };
    const handleTool = (name: string, callId: string, args: string) => {
      enqueue(async () => {
        const result = await h().tool(name, args);
        h().clock(result.state);
        silences = 0;
        send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify(result.output) } });
        // Tool output can arrive before response.done. A response.create at
        // that point is rejected because the previous response is still active.
        responseNeeded = true;
        respondWhenQuiet();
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
      const categoryId = id ? utteranceCategories.get(id) : undefined;
      if (id) utteranceCategories.delete(id);
      const lineId = id || crypto.randomUUID();
      const entry = { id: lineId, speaker, categoryId, text: text.trim().slice(0, 8000) };
      unsaved.set(lineId, entry);
      enqueue(async () => {
        const result = await h().transcript([entry]);
        unsaved.delete(lineId);
        h().clock(result.state);
      });
    };

    // The page clock keeps advancing even when the voice transport closes.
    expiryTimer = setInterval(checkExpiry, 500);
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
        channel.onclose = () => fail("The voice connection closed. Reconnect to resume or end the interview.");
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
            case "response.created":
              responseActive = true;
              break;
            case "response.done":
              responseActive = false;
              respondWhenQuiet();
              break;
            case "output_audio_buffer.started":
              komeSpeaking = true;
              clearTimeout(replyTimer);
              clearTimeout(silence);
              h().state("speaking");
              break;
            case "output_audio_buffer.stopped":
              komeSpeaking = false;
              if (ending) { h().state("ended"); h().finished(); stop(); return; }
              if (introducing) {
                // Generation can finish seconds before its audio reaches the candidate.
                introducing = false;
                advance("next_question");
                break;
              }
              if (!opened) {
                opened = true;
                stream?.getAudioTracks().forEach(track => { track.enabled = true; });
              }
              if (responseNeeded) { respondWhenQuiet(); break; }
              h().state("listening");
              armSilence();
              break;
            case "input_audio_buffer.speech_started":
              candidateSpeaking = true;
              clearTimeout(replyTimer);
              if (message.item_id && timing.current.clock?.category) {
                utteranceCategories.set(message.item_id, timing.current.clock.category.id);
              }
              clearTimeout(silence);
              silences = 0;
              break;
            case "input_audio_buffer.speech_stopped":
              candidateSpeaking = false;
              expectReply();
              respondWhenQuiet();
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
        channel.onopen = () => {
          expectReply();
          if (introducing) {
            note("Deliver the configured spoken introduction in full. Stop after the introduction and wait for the first category from the server.");
          }
          send(introducing ? { type: "response.create", response: { tool_choice: "none" } } : { type: "response.create" });
        };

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
    return () => { drain.current = null; clearInterval(expiryTimer); stop(); };
  }, [active]);

  return <audio ref={audio} autoPlay />;
}
