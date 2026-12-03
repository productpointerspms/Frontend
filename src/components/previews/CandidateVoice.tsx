"use client";

import { useEffect, useRef } from "react";

export type VoiceState = "connecting" | "speaking" | "listening" | "ended" | "failed";

// After Kome stops talking, this much silence counts as "nothing said yet".
// The first silence prompts Kome to check in; the second moves the interview on.
const SILENCE_MS = 12000;

type Handlers = {
  microphone?: string;
  speaker?: string;
  maxFollowUps: number;
  // The question the session starts on; Kome is told every question from here on.
  startQuestionId: string;
  questionIds: string[];
  connect: (startQuestionId: string, sdp: string, signal: AbortSignal) => Promise<{ sdp: string }>;
  // A finished piece of the candidate's spoken answer, for the current question.
  transcript: (questionId: string, text: string) => void;
  // Kome moved on; questionId is the new current question.
  question: (questionId: string) => void;
  speech: (text: string, done: boolean) => void;
  state: (state: VoiceState, message?: string) => void;
  // Kome finished the last question and said goodbye.
  finished: () => void;
};

/**
 * One continuous voice session that Kome leads from the first question to the
 * last. Kome must report every follow-up and every move on through tools; this
 * component counts follow-ups and refuses one beyond the limit, so the limit
 * does not depend on the model obeying its instructions.
 */
export function CandidateVoice({ active, handlers }: { active: boolean; handlers: Handlers }) {
  const audio = useRef<HTMLAudioElement>(null);
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    if (!active) return;
    const h = () => latest.current;
    const abort = new AbortController();
    let peer: RTCPeerConnection | undefined;
    let stream: MediaStream | undefined;
    let channel: RTCDataChannel | undefined;
    let silence: ReturnType<typeof setTimeout> | undefined;
    let current = h().startQuestionId;
    const followUps = new Map<string, number>();
    // Which question each spoken answer belongs to, fixed when the speech is
    // captured: its transcript can arrive after Kome has already moved on.
    const answerFor = new Map<string, string>();
    const handledCalls = new Set<string>();
    let silences = 0;
    let ending = false;
    let opened = false;
    let spoken = { response: "", text: "" };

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
      peer?.close();
      stream?.getTracks().forEach(track => track.stop());
      if (audio.current) audio.current.srcObject = null;
    };
    const armSilence = () => {
      clearTimeout(silence);
      if (ending) return;
      silence = setTimeout(() => {
        silences += 1;
        send({
          type: "conversation.item.create",
          item: {
            type: "message",
            role: "system",
            content: [{
              type: "input_text",
              text: silences === 1
                ? "The candidate has been silent since your last turn. Check once whether they are finished."
                : "The candidate is still silent. Treat their answer as finished and move on.",
            }],
          },
        });
        send({ type: "response.create" });
      }, SILENCE_MS);
    };
    const answerTool = (callId: string, output: object) => {
      send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify(output) } });
      send({ type: "response.create" });
    };
    // Kome names the question with every tool call. If it moved ahead without
    // reporting next_question, follow it, so the screen and saved answers never
    // fall behind what Kome is asking. It can never move backwards.
    const syncTo = (questionId: unknown) => {
      const ids = h().questionIds;
      if (typeof questionId === "string" && ids.indexOf(questionId) > ids.indexOf(current)) {
        current = questionId;
        silences = 0;
        h().question(questionId);
      }
    };
    const handleTool = (name: string, callId: string, args: { question_id?: unknown }) => {
      const ids = h().questionIds;
      syncTo(args.question_id);
      if (name === "ask_follow_up") {
        const used = followUps.get(current) ?? 0;
        if (used >= h().maxFollowUps) {
          answerTool(callId, { allowed: false, reason: `The follow-up limit of ${h().maxFollowUps} is reached. Call next_question now and move on.` });
          return;
        }
        followUps.set(current, used + 1);
        answerTool(callId, { allowed: true, followUpsUsed: used + 1, limit: h().maxFollowUps });
      } else if (name === "next_question") {
        const next = ids[ids.indexOf(current) + 1];
        silences = 0;
        if (next) {
          current = next;
          h().question(next);
          answerTool(callId, { ok: true, nextQuestionId: next });
        } else {
          answerTool(callId, { ok: true, last: true, instruction: "That was the last question. Call end_interview." });
        }
      } else if (name === "end_interview") {
        ending = true;
        clearTimeout(silence);
        // Stop listening at once, so further speech cannot start another reply,
        // and finish even if the goodbye's playback event never arrives.
        stream?.getAudioTracks().forEach(track => { track.enabled = false; });
        setTimeout(() => { if (!abort.signal.aborted) { h().state("ended"); h().finished(); stop(); } }, 15000);
        answerTool(callId, { ok: true, instruction: "Thank the candidate briefly and close." });
      }
    };

    (async () => {
      h().state("connecting");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { ...(h().microphone ? { deviceId: { exact: h().microphone } } : {}), echoCancellation: true, noiseSuppression: true },
        });
        if (abort.signal.aborted) { stream.getTracks().forEach(t => t.stop()); return; }
        // Muted until Kome finishes the opening, so the greeting is not interrupted by echo.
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
          if (peer?.connectionState === "failed") fail("The voice connection was lost. Reconnecting resumes from your current question.");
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
            case "response.output_audio_transcript.done":
              h().speech(typeof message.transcript === "string" ? message.transcript : spoken.text, true);
              break;
            case "output_audio_buffer.started":
              clearTimeout(silence);
              h().state("speaking");
              break;
            case "output_audio_buffer.stopped":
              if (ending) { h().state("ended"); h().finished(); stop(); return; }
              if (!opened) {
                opened = true;
                stream?.getAudioTracks().forEach(track => { track.enabled = true; });
              }
              h().state("listening");
              armSilence();
              break;
            case "input_audio_buffer.speech_started":
              clearTimeout(silence);
              silences = 0;
              break;
            case "input_audio_buffer.committed":
              if (message.item_id) answerFor.set(message.item_id, current);
              break;
            case "conversation.item.input_audio_transcription.completed":
              if (message.transcript?.trim()) h().transcript(answerFor.get(message.item_id) ?? current, message.transcript.trim());
              break;
            case "response.output_item.done":
              // The finished item always carries the tool name and call id.
              if (message.item?.type === "function_call" && !handledCalls.has(message.item.call_id)) {
                handledCalls.add(message.item.call_id);
                let args: { question_id?: unknown } = {};
                try { args = JSON.parse(message.item.arguments || "{}"); } catch { /* No arguments. */ }
                handleTool(message.item.name, message.item.call_id, args);
              }
              break;
            case "error":
              if (!opened) fail("The interviewer could not start. Check your connection and try again.");
              break;
          }
        };
        channel.onopen = () => send({ type: "response.create" });
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        const answer = await h().connect(current, offer.sdp!, abort.signal);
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
