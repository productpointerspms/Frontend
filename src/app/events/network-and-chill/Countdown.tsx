"use client";

import { useEffect, useState } from "react";
import { Hourglass } from "lucide-react";
import styles from "./event.module.css";

// Saturday 12 December 2026, 11:00 AM WAT (arrival opens).
const FALLBACK_STARTS_AT = Date.parse("2026-12-12T11:00:00+01:00");
const labels = ["Days", "Hours", "Mins", "Secs"];

export default function Countdown({ startsAt: startsAtIso }: { startsAt?: string }) {
  // The API date is the source of truth, so the countdown can't drift from the real event.
  const parsed = startsAtIso ? Date.parse(startsAtIso) : NaN;
  const startsAt = Number.isNaN(parsed) ? FALLBACK_STARTS_AT : parsed;
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, startsAt - Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [startsAt]);

  const seconds = remaining === null ? null : Math.floor(remaining / 1000);
  const values = seconds === null ? [null, null, null, null] : [
    Math.floor(seconds / 86400),
    Math.floor((seconds % 86400) / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60,
  ];

  return (
    <div className={styles.countdown}>
      <p><Hourglass size={18} aria-hidden="true" /> {remaining === 0 ? "The gathering has started" : "Countdown to the Gathering"}</p>
      <div className={styles.timer} role="timer" aria-label="Time until NETWORK & CHILL">
        {values.map((value, index) => (
          <div key={labels[index]}><strong>{value === null ? "––" : String(value).padStart(2, "0")}</strong><span>{labels[index]}</span></div>
        ))}
      </div>
      <Sparks className={styles.countdownSparks} />
    </div>
  );
}

/** Three small yellow strokes the designer uses as emphasis marks. */
export function Sparks({ className }: { className?: string }) {
  return (
    <svg className={className} width="54" height="42" viewBox="0 0 54 42" fill="none" aria-hidden="true">
      <path d="M6 4 L9 24" stroke="#ffbb1d" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M24 2 L17 26" stroke="#ffbb1d" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M50 24 L32 32" stroke="#ffbb1d" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}
