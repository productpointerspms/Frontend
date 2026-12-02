"use client";

import Image from "next/image";
import { Check, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { requestInterview } from "@/lib/interview";
import styles from "./interview.module.css";

type CandidateStatus = "Under review" | "Shortlisted" | "Accepted" | "Rejected";
type Progress = {
  applicationReceivedAt: string;
  interviewCompletedAt: string;
  status: CandidateStatus;
};

const decisionMessages: Record<CandidateStatus, { title: string; detail: string }> = {
  "Under review": { title: "Decision", detail: "We’ll email you within 14 days, whatever the outcome." },
  Shortlisted: { title: "Shortlisted", detail: "Check your email for next steps." },
  Accepted: { title: "Accepted", detail: "The admissions team will share your next steps." },
  Rejected: { title: "Not selected for this batch", detail: "Check your email for ways to prepare and reapply." },
};

export function CandidateProgress() {
  const [progress, setProgress] = useState<Progress>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const retryRequest = useCallback(() => {
    setProgress(undefined);
    setError("");
    setRetry(attempt => attempt + 1);
  }, []);

  useEffect(() => {
    window.addEventListener("hashchange", retryRequest);
    return () => window.removeEventListener("hashchange", retryRequest);
  }, [retryRequest]);

  useEffect(() => {
    const controller = new AbortController();
    const token = window.location.hash.slice(1);
    if (!token) {
      void Promise.resolve().then(() => {
        if (!controller.signal.aborted) setError("Open the private progress link from your interview completion email.");
      });
    } else {
      requestInterview<Progress>(token, "/progress", "GET", undefined, controller.signal)
        .then(data => { if (!controller.signal.aborted) setProgress(data); })
        .catch(() => {
          if (!controller.signal.aborted)
            setError("We couldn’t load your progress. Reopen the link from your completion email or try again.");
        });
    }
    return () => controller.abort();
  }, [retry]);

  const decision = progress ? decisionMessages[progress.status] : null;
  const decided = Boolean(progress && progress.status !== "Under review");
  const steps = [
    { title: "Application received", detail: "Your details are with us.", complete: true },
    { title: "Interview completed", detail: "Thank you for taking the time.", complete: true },
    { title: "Under review", detail: "Our team is going through your interview.", complete: decided },
    { title: decision?.title, detail: decision?.detail, complete: decided },
  ];

  return (
    <main className={styles.experience}>
      <header className={styles.brand}>
        <Image src="/pp_logo2.png" width={176} height={34} alt="ProductPointers" priority />
      </header>
      <section className={styles.progressCard} aria-labelledby="candidate-progress-title">
        <h1 id="candidate-progress-title">Your progress</h1>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button type="button" className={styles.progressRetry} onClick={retryRequest}>Try again</button>
          </>
        ) : progress ? (
          <ol className={styles.timeline}>
            {steps.map((step, index) => (
              <li key={index} aria-current={index === (decided ? 3 : 2) ? "step" : undefined}>
                <span className={styles.stepMarker} data-complete={step.complete} aria-hidden="true">
                  {step.complete ? <Check size={16} /> : index + 1}
                </span>
                <div><strong>{step.title}</strong><p>{step.detail}</p></div>
              </li>
            ))}
          </ol>
        ) : <p className={styles.progressLoading} role="status"><Loader2 size={16} aria-hidden />Loading your progress…</p>}
      </section>
    </main>
  );
}
