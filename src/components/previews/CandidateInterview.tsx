"use client";

import Image from "next/image";
import { Captions, CircleCheck, CircleHelp, Mic, ShieldAlert, Video, VideoOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { candidateProgressPath, requestInterview as request } from "@/lib/interview";
import { readFrame } from "@/lib/faceMonitor";
import { CandidateVoice, type VoiceState } from "./CandidateVoice";
import { KomeVoice, type KomeClock } from "./KomeVoice";
import { ProgramDialog } from "./ProgramControls";
import { CandidateInterviewSetup } from "./CandidateInterviewSetup";
import { formatTime, MediaPreview } from "./InterviewMedia";
import styles from "./program.module.css";
import ui from "./interview.module.css";

type Session = {
  deadline: string | null;
  intro?: string;
  submitted: string | null;
  incomplete?: boolean;
  progressToken?: string;
  questions?: { id: string; group: string; prompt: string }[];
  answers: Record<string, string>;
  flags?: number;
  flagLimit?: number;
  maxFollowUps?: number;
  disqualified?: boolean;
  // Kome v2: interview by track and category; the backend owns the clock.
  version?: 2;
  track?: { id: string; name: string };
  categories?: { number: number; id: string; name: string }[];
  categorySeconds?: number;
  state?: KomeClock;
};
type FlagType = "face_missing" | "multiple_faces" | "looking_away" | "camera_off" | "microphone_off";

// How long a condition must last before it counts as a breach. Short enough to
// catch a candidate leaving the frame, long enough to ignore a blink or a glitch.
const BREACH_MS: Record<"face_missing" | "multiple_faces" | "looking_away", number> = {
  face_missing: 3000,
  multiple_faces: 2000,
  looking_away: 3000,
};
const FLAG_MESSAGES: Record<FlagType, string> = {
  face_missing: "Your face is not visible. Keep your face in the camera frame.",
  multiple_faces: "More than one person was detected. Only you may be on camera.",
  looking_away: "You looked away from the screen. Keep facing the screen while you answer.",
  camera_off: "Your camera turned off. Keep your camera on for the whole interview.",
  microphone_off: "Your microphone stopped. Keep your microphone on for the whole interview.",
};
// Titles from the Figma interview room, by question id; other questions show their group.
const TITLES: Record<string, string> = {
  foundation: "Your product foundations",
  frameworks: "Product frameworks",
  project: "A real project",
  discovery: "From discovery to launch",
  prioritisation: "Prioritising work",
  commitment: "Your commitment",
};

export function CandidateInterview() {
  const [token, setToken] = useState("");
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<"end" | "help" | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const cameraStream = useRef<MediaStream | null>(null);
  const cameraRequest = useRef(0);
  const cameraDevice = useRef("");
  const [microphone, setMicrophone] = useState("");
  const [speaker, setSpeaker] = useState("");
  // On by default so candidates can read what Kome says, as well as hear it.
  const [captions, setCaptions] = useState(true);
  const [komeSays, setKomeSays] = useState({ text: "", done: false });
  const [index, setIndex] = useState(0);
  const [voice, setVoice] = useState<{ state: VoiceState; message?: string }>({ state: "connecting" });
  const [voiceRun, setVoiceRun] = useState(0);
  const [warning, setWarning] = useState<{ type: FlagType; count: number; limit: number } | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  const answers = useRef<Record<string, string>>({});
  // Kome v2: the backend clock, and the browser's offset from server time.
  const [clock, setClock] = useState<KomeClock | null>(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const [komeFinished, setKomeFinished] = useState(false);
  const lastServerTime = useRef(0);
  const drainVoice = useRef<(() => Promise<void>) | null>(null);
  const [incomplete, setIncomplete] = useState(false);
  const applyClock = useCallback((state?: KomeClock) => {
    if (!state) return;
    const received = Date.parse(state.serverTime);
    if (received < lastServerTime.current) return;
    lastServerTime.current = received;
    setClock(state);
    setOffsetMs(Date.parse(state.serverTime) - Date.now());
    if (state.phase === "ended") setKomeFinished(true);
  }, []);
  const video = useRef<HTMLVideoElement>(null);
  const submitting = useRef(false);

  useEffect(() => {
    const credential = window.location.hash.slice(1);
    if (!credential) {
      setError("Open the private interview link from your application email.");
      return;
    }
    setToken(credential);
    request<Session>(credential, "")
      .then((data) => {
        if (data.progressToken) {
          window.location.replace(candidateProgressPath(data.progressToken));
          return;
        }
        setSession(data);
        setIncomplete(Boolean(data.incomplete));
        applyClock(data.state);
        answers.current = { ...data.answers };
        // Resume at the first question without an answer.
        setIndex(Math.max(0, data.questions?.findIndex((q) => !data.answers[q.id]) ?? 0));
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => () => {
    cameraRequest.current += 1;
    cameraStream.current?.getTracks().forEach(track => track.stop());
  }, []);

  function stopCamera() {
    cameraRequest.current += 1;
    cameraStream.current?.getTracks().forEach(track => track.stop());
    cameraStream.current = null;
    setStream(null);
    setCameraBusy(false);
  }

  async function connectCamera(deviceId = cameraDevice.current) {
    stopCamera();
    const attempt = cameraRequest.current;
    cameraDevice.current = deviceId;
    setCameraBusy(true);
    setCameraError("");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : true,
      });
      if (attempt !== cameraRequest.current) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      cameraStream.current = media;
      setStream(media);
      media.getVideoTracks().forEach(track => {
        track.onended = () => {
          if (cameraStream.current === media) {
            stopCamera();
            void reportFlag("camera_off");
          }
        };
      });
    } catch {
      if (attempt === cameraRequest.current) {
        setCameraError("Camera access is unavailable. Allow camera access in your browser and select Restart devices.");
      }
    } finally {
      if (attempt === cameraRequest.current) setCameraBusy(false);
    }
  }

  const live = Boolean(session?.deadline && !session.submitted && !submittedAt);
  const kome = session?.version === 2;
  const endingEarly = kome && !komeFinished && clock?.phase !== "finishing";
  const categorySeconds = clock?.categoryDeadline
    ? Math.max(0, Math.ceil((Date.parse(clock.categoryDeadline) - (now + offsetMs)) / 1000))
    : 0;
  // Ticks with the category clock: later categories' time is fixed.
  const interviewSeconds = clock
    ? clock.phase === "category"
      ? categorySeconds + Math.max(0, clock.interviewSecondsRemaining - clock.secondsRemaining)
      : clock.interviewSecondsRemaining
    : 0;
  const remaining = Math.max(0, Math.ceil((Date.parse(session?.deadline ?? "") - now) / 1000));
  const question = session?.questions?.[index];

  const submit = useCallback(async (endEarly = false, fromDialog = false) => {
    if (submitting.current || !token) return;
    submitting.current = true;
    setBusy(true);
    try {
      await drainVoice.current?.();
      const result = await request<{ incomplete?: boolean }>(token, "/submit", "POST", endEarly ? { endEarly: true } : undefined, AbortSignal.timeout(15000));
      setIncomplete(Boolean(result.incomplete));
      stopCamera();
      setDialog(null);
      setSubmittedAt(new Date().toISOString());
    } catch (e) {
      submitting.current = false;
      if (fromDialog) throw e;
      setError(e instanceof Error ? e.message : "Could not submit. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }, [token]);

  // Timer: submit what was said when time runs out.
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= Date.parse(session!.deadline!)) void submit();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [live, session, submit]);

  // Kome v2: ping while the page is open, so a dropped connection is measured
  // and the lost time returned on reconnect; refreshes the backend clock.
  useEffect(() => {
    if (!live || !kome || !token) return;
    const beat = () => request<{ state: KomeClock }>(token, "/heartbeat", "POST")
      .then(result => applyClock(result.state))
      .catch(() => undefined);
    beat();
    const timer = window.setInterval(beat, 10000);
    return () => window.clearInterval(timer);
  }, [live, kome, token, applyClock]);

  // Reports a breach. The server keeps the count; the third ends the interview.
  const reportFlag = useCallback(async (type: FlagType) => {
    if (!token || submitting.current) return;
    try {
      const result = await request<{ flags: number; flagLimit: number; disqualified: boolean }>(token, "/flag", "POST", { type });
      setWarning({ type, count: result.flags, limit: result.flagLimit });
      if (result.disqualified) {
        submitting.current = true;
        stopCamera();
        setSession(previous => previous && { ...previous, disqualified: true });
        setSubmittedAt(new Date().toISOString());
      }
    } catch {
      // The interview may already have ended; nothing else to do.
    }
  }, [token]);

  // Proctoring: watch the camera throughout the interview.
  useEffect(() => {
    if (!live || !stream) return;
    let stopped = false;
    const since: Partial<Record<keyof typeof BREACH_MS, number>> = {};
    const loop = async () => {
      while (!stopped) {
        const element = video.current;
        const reading = element ? await readFrame(element).catch(() => null) : null;
        if (reading && !stopped) {
          const nowMs = Date.now();
          const conditions = {
            face_missing: reading.faces === 0,
            multiple_faces: reading.faces > 1,
            looking_away: reading.faces === 1 && reading.turned,
          };
          for (const key of Object.keys(conditions) as (keyof typeof conditions)[]) {
            if (!conditions[key]) { delete since[key]; continue; }
            since[key] ??= nowMs;
            if (nowMs - since[key]! >= BREACH_MS[key]) {
              delete since[key];
              void reportFlag(key);
            }
          }
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    };
    void loop();
    return () => { stopped = true; };
  }, [live, stream, reportFlag]);

  // Keep the camera on during the interview.
  useEffect(() => {
    if (live && !stream && !cameraBusy) void connectCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  const saveAnswer = useCallback((questionId: string, text: string) => {
    const answer = [answers.current[questionId], text].filter(Boolean).join("\n").slice(0, 8000);
    answers.current[questionId] = answer;
    request(token, "/answer", "PUT", { id: questionId, answer }).catch(() => {
      setError("An answer could not be saved. Check your connection.");
    });
  }, [token]);

  const done = Boolean(session?.submitted || submittedAt);
  const flagLimit = session?.flagLimit ?? 3;

  return (
    <main className={ui.experience}>
      <header className={ui.brand}>
        <Image src="/pp_logo2.png" width={176} height={34} alt="ProductPointers" priority />
      </header>
      {done ? (
        <section className={ui.completed} aria-labelledby="interview-completed">
          {session?.disqualified ? <ShieldAlert size={48} aria-hidden /> : <CircleCheck size={48} aria-hidden />}
          <p className={ui.eyebrow}>{session?.disqualified || incomplete ? "Interview ended" : kome ? "Status: Completed" : "Interview submitted"}</p>
          <h1 id="interview-completed">{session?.disqualified || incomplete ? "Your interview has ended." : kome ? "Interview Completed!" : "Interview completed."}</h1>
          {session?.disqualified
            ? <p>The interview ended after {flagLimit} proctoring warnings. Your responses so far have been submitted for review.</p>
            : incomplete ? <p>You ended your interview early. Our team will review the responses recorded so far.</p>
            : kome
              ? <>
                  <p>You have successfully completed your ProductPointers apprenticeship interview.</p>
                  <p><strong>Next steps:</strong> Our team will review your interview results and share the next steps with you.</p>
                </>
              : <p>Thank you. Your interview has been submitted successfully. The ProductPointers team will review your responses and share the next steps with you by email.</p>}
          {submittedAt && <p className={styles.hint}><strong>Submitted securely</strong><br />
            {new Date(submittedAt).toLocaleString("en-NG", { dateStyle: "long", timeStyle: "short" })}</p>}
          <p className={styles.hint}>You can safely close this window.</p>
        </section>
      ) : session && !session.deadline ? (
        <CandidateInterviewSetup
          token={token}
          stream={stream}
          cameraBusy={cameraBusy}
          connectCamera={connectCamera}
          microphone={microphone}
          onMicrophone={setMicrophone}
          speaker={speaker}
          onSpeaker={setSpeaker}
          onStart={() => void (async () => {
            setBusy(true);
            setError("");
            try {
              const started = await request<Session>(token, "/start", "POST");
              setNow(Date.now());
              setSession(started);
              applyClock(started.state);
              setIndex(0);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not start the interview.");
            } finally {
              setBusy(false);
            }
          })()}
          starting={busy}
          error={error || cameraError}
        />
      ) : session && (kome || question) ? (
        <div className={ui.layout}>
          <section className={ui.roomMedia} aria-label="Interview room">
            <div className={ui.stage}>
              <MediaPreview stream={stream} cameraOn={Boolean(stream)} videoRef={video} />
              <span className={ui.recording}><span aria-hidden />Interview recording</span>
            </div>
            {captions && (
              <p className={ui.caption} aria-label="What Kome is saying">
                {komeSays.text || "Kome's words appear here when the interviewer speaks."}
              </p>
            )}
            {/* Screen readers hear each finished reply once, not every streamed word. */}
            <p className={ui.srOnly} aria-live="polite">{captions && komeSays.done ? komeSays.text : ""}</p>
            {warning && (
              <div className={ui.warning} role="alert">
                <strong>Warning {warning.count} of {warning.limit}</strong>
                <span>{FLAG_MESSAGES[warning.type]} {warning.count < warning.limit ? `A ${ordinal(warning.limit)} warning ends the interview.` : ""}</span>
              </div>
            )}
            <div className={ui.controlBar}>
              <span className={ui.control}><Mic size={17} aria-hidden />Mic on</span>
              <span className={ui.control}>{stream ? <Video size={17} aria-hidden /> : <VideoOff size={17} aria-hidden />}{stream ? "Camera on" : "Camera off"}</span>
              <button type="button" className={ui.control} aria-pressed={captions} onClick={() => setCaptions(value => !value)}>
                <Captions size={17} aria-hidden />Captions
              </button>
              <button type="button" className={ui.control} onClick={() => setDialog("help")}>
                <CircleHelp size={17} aria-hidden />Help
              </button>
              <span className={ui.connection} data-state={voice.state}>
                {voice.state === "failed" ? "Disconnected" : voice.state === "connecting" ? "Connecting…" : "Connected"}
                <small>{voice.state === "speaking" ? "Kome is speaking" : voice.state === "listening" ? "Your turn" : voice.state === "connecting" ? "Please wait" : voice.state === "failed" ? "Reconnect to continue" : ""}</small>
              </span>
              <button
                type="button"
                className={ui.danger}
                disabled={busy}
                onClick={() => (kome && komeFinished ? void submit() : setDialog("end"))}
              >
                End interview
              </button>
            </div>
            {voice.state === "failed" && (
              <div className={ui.reconnect}>
                <p role="alert">{voice.message}</p>
                <button type="button" className={styles.primary} onClick={() => setVoiceRun(run => run + 1)}>Reconnect</button>
              </div>
            )}
            {cameraError && <p role="alert">{cameraError}</p>}
            {live && kome && <KomeVoice
              key={voiceRun}
              active={live}
              clock={clock}
              drain={drainVoice}
              offsetMs={offsetMs}
              handlers={{
                microphone,
                speaker,
                connect: (sdp, signal) => request(token, "/voice", "POST", { id: "kome", sdp }, signal),
                tool: (name, args) => request(token, "/tool", "POST", { name, arguments: args }, AbortSignal.timeout(15000)),
                transcript: (entries) => request(token, "/transcript", "POST", { entries }, AbortSignal.timeout(15000)),
                clock: applyClock,
                speech: (text, isDone) => setKomeSays({ text, done: isDone }),
                state: (state, message) => setVoice({ state, message }),
                finished: () => setKomeFinished(true),
              }}
            />}
            {live && !kome && question && <CandidateVoice
              key={voiceRun}
              active={live}
              handlers={{
                microphone,
                speaker,
                maxFollowUps: session.maxFollowUps ?? 2,
                startQuestionId: question.id,
                questionIds: session.questions!.map(q => q.id),
                connect: (startId, sdp, signal) => request(token, "/voice", "POST", { id: startId, sdp }, signal),
                transcript: saveAnswer,
                question: (id) => {
                  const next = session.questions!.findIndex(q => q.id === id);
                  if (next >= 0) setIndex(next);
                },
                speech: (text, isDone) => setKomeSays({ text, done: isDone }),
                state: (state, message) => setVoice({ state, message }),
                finished: () => void submit(),
              }}
            />}
          </section>
          {kome ? (
          <section className={ui.panel} aria-label="Current interview area">
            <div className={ui.progress}>
              <div className={ui.questionProgress}>
                <strong>
                  {clock?.category
                    ? `Area ${clock.category.number} of ${session.categories?.length ?? 6}`
                    : komeFinished || clock?.phase === "finishing" ? "All areas covered" : "Introduction"}
                </strong>
                {clock?.phase === "category" && <time>{formatTime(categorySeconds)} left in this area</time>}
              </div>
              <progress
                aria-label="Interview progress"
                value={clock?.category ? clock.category.number : komeFinished || clock?.phase === "finishing" ? session.categories?.length ?? 6 : 0}
                max={session.categories?.length ?? 6}
              />
            </div>
            <div className={ui.panelInner}>
              <p className={ui.eyebrow}>{session.track?.name ?? "Apprenticeship"} interview</p>
              <h1>{clock?.category?.name ?? (komeFinished ? "Interview complete" : "Welcome")}</h1>
              <p className={styles.hint}>
                {komeFinished
                  ? "Kome has finished. Select End interview to submit your interview."
                  : "Kome asks the questions aloud. Answer naturally with examples from your own experience. When you finish an answer, stop talking; Kome may ask a follow-up or move on."}
              </p>
              {clock?.phase === "category" && <p className={styles.hint}>Interview time left: {formatTime(interviewSeconds)}</p>}
              {error && <p className={styles.error} role="alert">{error}</p>}
            </div>
          </section>
          ) : question && (
          <section className={ui.panel} aria-label="Current question">
            <div className={ui.progress}>
              <div className={ui.questionProgress}>
                <strong>Question group {index + 1} of {session.questions!.length}</strong>
                <time>{formatTime(remaining)} remaining</time>
              </div>
              <progress aria-label="Interview progress" value={index + 1} max={session.questions!.length} />
            </div>
            <div className={ui.panelInner}>
              <p className={ui.eyebrow}>{question.group}</p>
              <h1>{TITLES[question.id] ?? question.group}</h1>
              <p className={ui.questionPrompt}>{question.prompt}</p>
              <p className={styles.hint}>Speak naturally and use examples from your experience. You don&apos;t need to rush. When you finish an answer, stop talking and Kome will move on.</p>
              {error && <p className={styles.error} role="alert">{error}</p>}
            </div>
          </section>
          )}
        </div>
      ) : (
        <section className={ui.completed}>
          <h1>Apprenticeship scholarship interview</h1>
          {error ? <p role="alert">{error}</p> : <p role="status">Opening interview…</p>}
        </section>
      )}
      {dialog === "end" && (
        <ProgramDialog title="End your interview?" close={() => setDialog(null)} save="End interview" danger submit={() => submit(endingEarly, true)}>
          {endingEarly && <p>If you end before completing all areas, your interview will be marked incomplete for staff review.</p>}
          <p>Ending your interview will submit the responses recorded so far. You won&apos;t be able to return to this session after submission.</p>
        </ProgramDialog>
      )}
      {dialog === "help" && (
        <ProgramDialog title="Interview help" close={() => setDialog(null)}>
          {kome ? <>
            <p>Kome asks questions aloud on six areas of your track. Answer naturally, then stop talking when you are done; Kome may ask a follow-up or move to the next area.</p>
            <p>Keep your face in the camera frame and face the screen. If the voice connection drops, select Reconnect: the interview resumes where you were, and time lost to the connection is given back (up to two minutes in total).</p>
          </> : <>
            <p>Kome asks each question aloud. Answer naturally, then stop talking when you are done; Kome moves on by itself.</p>
            <p>Keep your face in the camera frame and face the screen. If the voice connection drops, select Reconnect: the interview resumes from your current question and the timer keeps running.</p>
          </>}
        </ProgramDialog>
      )}
    </main>
  );
}

function ordinal(n: number) {
  return n === 3 ? "third" : n === 2 ? "second" : `${n}th`;
}
