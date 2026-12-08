"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Clock3, MapPin } from "lucide-react";
import { EventApiError, NETWORK_CHILL_EVENT_SLUG, errorMessage, submitRsvp, type RsvpResult } from "@/lib/event";
import styles from "@/components/checkout/checkout.module.css";

function normalizePhone(input: string): string | null {
  const compact = input.replace(/[\s()-]/g, "");
  return /^0[789][01]\d{8}$/.test(compact) || /^\+\d{8,15}$/.test(compact) ? compact : null;
}

export default function RsvpForm() {
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", membership: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ message: string; noRsvp: boolean } | null>(null);
  const [result, setResult] = useState<RsvpResult | null>(null);

  const bind = (name: keyof typeof form, errorKey: string = name) => ({
    id: name,
    name,
    value: form[name],
    "aria-invalid": fieldErrors[errorKey] ? true : undefined,
    "aria-describedby": fieldErrors[errorKey] ? `${errorKey}-error` : undefined,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setForm(previous => ({ ...previous, [name]: e.target.value }));
      setFieldErrors(previous => ({ ...previous, [errorKey]: "" }));
    },
  });
  const fieldError = (name: string) => fieldErrors[name] ? <span id={`${name}-error`} role="alert" style={{ color: "#c0262d", fontWeight: 500 }}>{fieldErrors[name]}</span> : null;

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (submitting) return;
    const phoneNumber = normalizePhone(form.phone);
    if (!phoneNumber) {
      setFieldErrors({ phoneNumber: "Enter a Nigerian number like 0803 123 4567, or an international number starting with + and the country code." });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const data = await submitRsvp(NETWORK_CHILL_EVENT_SLUG, {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phoneNumber,
        membership: form.membership.trim(),
      });
      setResult(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err instanceof EventApiError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError({
        message: errorMessage(err, "We couldn't confirm your attendance. Please try again."),
        // 404: RSVP is switched off for this event; point people to the tickets.
        noRsvp: err instanceof EventApiError && err.kind === "unavailable",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="rsvp-title">
        <header className={styles.header}>
          <div><p>FREE FOR THE COMMUNITY</p><h1 id="rsvp-title">{result ? "Attendance Confirmed" : "Confirm Your Attendance"}</h1></div>
        </header>

        {result ? (
          <div className={`${styles.body} ${styles.success}`} role="status">
            <div className={styles.successIcon}><Check size={38} strokeWidth={2.5} aria-hidden="true" /></div>
            <p className={styles.eyebrow}>YOU&apos;RE ON THE LIST</p>
            <h2>Your attendance is confirmed!</h2>
            <p className={styles.successIntro}>
              Thank you, {form.fullName.trim().split(/\s+/)[0]}! {result.alreadyConfirmed
                ? "You'd already confirmed your attendance with this email, so there's nothing more to do."
                : "We've sent a confirmation email, so check your inbox and spam folder."} See you at {result.eventTitle || "NETWORK & CHILL"}.
            </p>
            <dl className={styles.receipt}>
              <div><dt>Date</dt><dd>Saturday, 12 December 2026</dd></div>
              <div><dt>Arrival</dt><dd>11:00 AM – 12:00 PM</dd></div>
              <div><dt>Venue</dt><dd>JJT Park, Alausa, Ikeja, Lagos</dd></div>
            </dl>
            <Link className={styles.primary} href="/events/network-and-chill">BACK TO THE EVENT <ArrowRight size={20} aria-hidden="true" /></Link>
            <p className={styles.support}>Need a hand? <a href="mailto:support@productpointers.com">Contact support</a></p>
          </div>
        ) : (
          <form className={`${styles.body} ${styles.form}`} onSubmit={submit}>
            <div className={styles.event} style={{ marginBottom: 32 }}>
              <p className={styles.eyebrow}>NETWORK &amp; CHILL</p>
              <p className={styles.subtitle}>Free for ProductPointers alumni, mentors and community members.</p>
              <div className={styles.eventDetails}><span><CalendarDays /> Saturday, 12 December 2026</span><span><Clock3 /> 11:00 AM – 12:00 PM</span><span><MapPin /> JJT Park, Lagos</span></div>
            </div>
            <fieldset className={styles.fields} disabled={submitting}>
              <label className={styles.full} htmlFor="fullName">Full Name *<input {...bind("fullName")} required pattern=".*\S.*" maxLength={200} autoComplete="name" placeholder="Blessing Okomor" />{fieldError("fullName")}</label>
              <label className={styles.full} htmlFor="email">Email Address *<input {...bind("email")} required type="email" autoComplete="email" placeholder="blessing@example.com" />{fieldError("email")}</label>
              <label className={styles.full} htmlFor="phone">Phone Number *<input {...bind("phone", "phoneNumber")} required type="tel" autoComplete="tel" placeholder="0803 123 4567 or +44 7700 900123" />{fieldError("phoneNumber")}</label>
              <label className={styles.full} htmlFor="membership">ProductPointers Track / Program / Role *<input {...bind("membership")} required pattern=".*\S.*" maxLength={300} placeholder="e.g. Cohort 4 Alumnus / Mentor" />{fieldError("membership")}</label>
            </fieldset>
            {error && <p className={styles.notice} role="alert">{error.message}{error.noRsvp && <> <Link href="/events/network-and-chill#tickets">See ticket options</Link>.</>}</p>}
            <div className={styles.actions}>
              <Link className={styles.back} href="/events/network-and-chill">Back</Link>
              <button className={styles.primary} type="submit" disabled={submitting}>{submitting ? "CONFIRMING…" : "CONFIRM MY ATTENDANCE"}</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
