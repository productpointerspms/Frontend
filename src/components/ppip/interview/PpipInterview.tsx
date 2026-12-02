"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Clock, Loader2 } from "lucide-react";
import {
  InterviewApiError,
  clearInterviewToken,
  readInterview,
  saveInterviewAnswer,
  startInterview,
  submitInterview,
  takeInterviewToken,
  type InterviewState,
} from "@/lib/interview";
import styles from "./interview.module.css";

type Phase =
  | { k: "loading" }
  | { k: "no-token" }
  | { k: "invalid" }
  | { k: "error"; message: string }
  | { k: "ready"; data: InterviewState }
  | { k: "active"; data: InterviewState }
  | { k: "done"; timedOut: boolean };

const CHECKS = [
  "I understand this interview is run by AI. My answers are scored against the same criteria as every applicant, then reviewed by the ProductPointers team.",
  "I'm in a quiet place with a stable network, and my device is charged.",
  "I have the time to finish in one sitting and I'm ready to start the timer. It can't be paused.",
];

const clock = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export default function PpipInterview() {
  const [phase, setPhase] = useState<Phase>({ k: "loading" });
  const token = useRef<string | null>(null);

  const apply = useCallback((data: InterviewState) => {
    if (data.submitted) { clearInterviewToken(); setPhase({ k: "done", timedOut: false }); }
    else setPhase({ k: data.deadlineMs ? "active" : "ready", data });
  }, []);

  const load = useCallback(async () => {
    setPhase({ k: "loading" });
    token.current = token.current ?? takeInterviewToken();
    if (!token.current) { setPhase({ k: "no-token" }); return; }
    try {
      apply(await readInterview(token.current));
    } catch (err) {
      if (err instanceof InterviewApiError && err.kind === "unauthorized") setPhase({ k: "invalid" });
      else setPhase({ k: "error", message: err instanceof Error ? err.message : "Something went wrong." });
    }
  }, [apply]);

  useEffect(() => { window.scrollTo({ top: 0 }); void load(); }, [load]);

  return (
    <div className={styles.page}>
      <main className={styles.card} aria-live="polite">
        {phase.k === "loading" && <Notice icon={<Loader2 className={styles.spin} size={22} aria-hidden="true" />} title="Loading your interview…" />}
        {phase.k === "no-token" && <Notice title="Open your interview from your email" body="Your interview link is personal to you. Open the “Start my interview” link in the email we sent after your application. If you can't find it, check your spam folder or contact the ProductPointers team." />}
        {phase.k === "invalid" && <Notice title="This link is no longer valid" body="It may have expired or been replaced by a newer one. Use the latest interview email we sent you, or contact the ProductPointers team and we'll send a fresh link." />}
        {phase.k === "error" && <Notice title="We couldn't load your interview" body={phase.message} action={<button className={styles.primary} onClick={() => void load()}>Try again</button>} />}
        {phase.k === "ready" && token.current && <Precheck data={phase.data} token={token.current} onStarted={apply} />}
        {phase.k === "active" && token.current && <Interview data={phase.data} token={token.current} onDone={(timedOut) => { clearInterviewToken(); setPhase({ k: "done", timedOut }); }} onStale={() => void load()} />}
        {phase.k === "done" && <Done timedOut={phase.timedOut} />}
      </main>
    </div>
  );
}

function Notice({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return <div className={styles.body}><div className={styles.centre}>{icon}<h1>{title}</h1>{body && <p>{body}</p>}{action}</div></div>;
}

function Precheck({ data, token, onStarted }: { data: InterviewState; token: string; onStarted: (d: InterviewState) => void }) {
  const [checked, setChecked] = useState<boolean[]>(() => CHECKS.map(() => false));
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  async function start() {
    setStarting(true); setError("");
    try { onStarted(await startInterview(token)); }
    catch (err) { setError(err instanceof Error ? err.message : "We couldn't start the interview."); setStarting(false); }
  }
  return (
    <>
      <header className={styles.header}>
        <p className={styles.eyebrow}>PPIP scholarship · AI interview</p>
        <h1>Get ready for your interview</h1>
        <p>{data.questions.length ? `${data.questions.length} questions, answered in writing, in one timed sitting.` : "A short timed interview, answered in writing."}</p>
      </header>
      <div className={styles.body}>
        {data.intro && <p className={styles.intro}>{data.intro}</p>}
        <div className={styles.checks}>
          {CHECKS.map((text, i) => (
            <label key={text}><input type="checkbox" checked={checked[i]} onChange={(e) => setChecked((c) => c.map((v, j) => (j === i ? e.target.checked : v)))} /><span>{text}</span></label>
          ))}
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primary} disabled={!checked.every(Boolean) || starting} onClick={() => void start()}>
          {starting ? <><Loader2 className={styles.spin} size={16} aria-hidden="true" /> Starting…</> : "Start interview"}
        </button>
      </div>
    </>
  );
}

function Interview({ data, token, onDone, onStale }: { data: InterviewState; token: string; onDone: (timedOut: boolean) => void; onStale: () => void }) {
  const { questions, deadlineMs } = data;
  const [answers, setAnswers] = useState<Record<string, string>>(data.answers);
  const [index, setIndex] = useState(() => {
    const firstOpen = questions.findIndex((q) => !data.answers[q.id]?.trim());
    return firstOpen === -1 ? 0 : firstOpen;
  });
  const [remaining, setRemaining] = useState(() => (deadlineMs ?? 0) - Date.now());
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const saved = useRef<Record<string, string>>(data.answers);
  const answersRef = useRef(answers);
  const finishing = useRef(false);
  useEffect(() => { answersRef.current = answers; }, [answers]);

  const question = questions[index];

  /** Saves one answer if it changed since the last successful save. Throws on failure. */
  const persist = useCallback(async (id: string) => {
    const text = answersRef.current[id] ?? "";
    if (text === (saved.current[id] ?? "")) return;
    setSaveState("saving");
    try {
      await saveInterviewAnswer(token, id, text);
      saved.current = { ...saved.current, [id]: text };
      setSaveState("saved");
    } catch (err) { setSaveState("failed"); throw err; }
  }, [token]);

  const finish = useCallback(async (timedOut: boolean) => {
    if (finishing.current) return;
    finishing.current = true; setSubmitting(true); setError("");
    try {
      for (const q of questions) { try { await persist(q.id); } catch (err) { if (!timedOut) throw err; } }
      await submitInterview(token);
      onDone(timedOut);
    } catch (err) {
      finishing.current = false; setSubmitting(false); setConfirming(false);
      if (err instanceof InterviewApiError && err.kind === "conflict") { onStale(); return; }
      setError(err instanceof Error ? err.message : "We couldn't submit your interview. Please try again.");
    }
  }, [onDone, onStale, persist, questions, token]);

  // Countdown from the server deadline; submits what's saved when time runs out.
  useEffect(() => {
    if (deadlineMs == null) return;
    const id = setInterval(() => {
      const left = deadlineMs - Date.now();
      setRemaining(left);
      if (left <= 0) { clearInterval(id); void finish(true); }
    }, 1000);
    if (deadlineMs - Date.now() <= 0) void finish(true);
    return () => clearInterval(id);
  }, [deadlineMs, finish]);

  // Autosave shortly after the applicant stops typing.
  const current = question ? answers[question.id] : undefined;
  useEffect(() => {
    if (!question || finishing.current) return;
    const id = question.id;
    if ((answersRef.current[id] ?? "") === (saved.current[id] ?? "")) return;
    const t = setTimeout(() => { void persist(id).catch(() => undefined); }, 1500);
    return () => clearTimeout(t);
  }, [current, question, persist]);

  async function go(next: number) {
    setError("");
    try { await persist(question.id); setIndex(next); setConfirming(false); }
    catch (err) {
      if (err instanceof InterviewApiError && err.kind === "conflict") { onStale(); return; }
      setError("We couldn't save your answer. Check your connection and try again. Your text is still here.");
    }
  }

  if (!question) return <Notice title="No questions are available" body="Please contact the ProductPointers team." />;
  const unanswered = questions.filter((q) => !(answers[q.id] ?? "").trim()).length;
  const last = index === questions.length - 1;
  const low = remaining < 120_000;

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headRow}>
          <div><p className={styles.eyebrow}>Question {index + 1} of {questions.length}{question.group ? ` · ${question.group}` : ""}</p><h1>AI interview</h1></div>
          <div className={`${styles.timer} ${low ? styles.low : ""}`} role="timer" aria-label="Time remaining"><Clock size={16} aria-hidden="true" />{clock(remaining)}</div>
        </div>
        <div className={styles.progress} aria-hidden="true"><i style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>
      </header>
      <div className={styles.body}>
        <label htmlFor="interview-answer" className={styles.prompt}>{question.prompt}</label>
        <textarea
          id="interview-answer"
          key={question.id}
          value={answers[question.id] ?? ""}
          onChange={(e) => setAnswers((a) => ({ ...a, [question.id]: e.target.value }))}
          placeholder="Type your answer. Use examples from your own experience."
          maxLength={10000}
          disabled={submitting}
          autoFocus
        />
        <p className={styles.saveState} role="status">
          {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : saveState === "failed" ? "Not saved yet. We'll retry when you continue." : "Your answers are saved as you go."}
        </p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {confirming ? (
          <div className={styles.confirm}>
            <p><strong>Submit your interview?</strong> {unanswered > 0 ? `${unanswered} of ${questions.length} questions are unanswered. ` : ""}You can't change your answers after you submit.</p>
            <div className={styles.actions}>
              <button className={styles.primary} disabled={submitting} onClick={() => void finish(false)}>{submitting ? <><Loader2 className={styles.spin} size={16} aria-hidden="true" /> Submitting…</> : "Yes, submit"}</button>
              <button className={styles.secondary} disabled={submitting} onClick={() => setConfirming(false)}>Keep editing</button>
            </div>
          </div>
        ) : (
          <div className={styles.actions}>
            <button className={styles.secondary} disabled={index === 0 || submitting} onClick={() => void go(index - 1)}>Back</button>
            {last
              ? <button className={styles.primary} disabled={submitting} onClick={async () => { try { await persist(question.id); setConfirming(true); } catch { setError("We couldn't save your answer. Check your connection and try again. Your text is still here."); } }}>Review and submit</button>
              : <button className={styles.primary} disabled={submitting} onClick={() => void go(index + 1)}>Next question</button>}
          </div>
        )}
      </div>
    </>
  );
}

function Done({ timedOut }: { timedOut: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <div className={styles.body}>
      <div className={styles.centre}>
        <span className={styles.check}><Check size={30} strokeWidth={1.5} aria-hidden="true" /></span>
        <h1 ref={heading} tabIndex={-1}>{timedOut ? "Time's up. Your interview was submitted" : "Interview completed"}</h1>
        <p>{timedOut ? "We submitted the answers you had saved when the timer ended. " : "Thank you for taking the time. "}Our team will review your interview and email you with next steps. Please check your inbox, and your spam folder, regularly.</p>
        <p className={styles.muted}>You can close this page now.</p>
      </div>
    </div>
  );
}
