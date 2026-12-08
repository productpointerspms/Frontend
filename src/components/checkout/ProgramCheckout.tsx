"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Clock3, Loader2, MapPin, UserRound } from "lucide-react";
import SurveyQuestions from "@/components/preregistration/SurveyQuestions";
import { registerApplication, buildResponses } from "@/lib/application";
import { validateRequiredAnswers } from "@/lib/programQuestions";
import { getCurrency } from "@/lib/pricing";
import { currencies, useLiveRates } from "@/lib/useLiveRates";
import { userMessage } from "@/lib/userMessage";
import {
  checkProgramAvailability,
  planSummary,
  quotePlan,
  resolvePlans,
  selectPlan,
  type Availability,
  type CheckoutProgram,
} from "@/lib/programCheckout";
import styles from "./checkout.module.css";
import local from "./program-checkout.module.css";

const titles = ["Order Summary", "Your Details", "Payment"];
const AVAILABILITY_TIMEOUT_MS = 10_000;

function formatStart(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(date);
}

export default function ProgramCheckout({ program }: { program: CheckoutProgram }) {
  const searchParams = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(1);
  // Holds the requested id; selectPlan resolves it once the backend's instalment plan is known.
  const [planId, setPlanId] = useState<string | null>(() => searchParams.get("plan"));
  const [person] = useState(() => searchParams.get("coach")?.trim().slice(0, 80) || undefined);

  const [availability, setAvailability] = useState<Availability>({ state: "checking" });
  const plans = resolvePlans(program, availability);
  const plan = selectPlan(program, plans, planId);
  const quote = quotePlan(program, plan, availability);
  const rates = useLiveRates(quote.dueTodayNgn ?? plan.amountNgn, searchParams.get("currency"));
  const { currency, setCurrency, formatLive } = rates;

  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const focusTop = useCallback(() => {
    requestAnimationFrame(() => {
      heading.current?.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, []);
  const go = useCallback((next: number) => { setStep(next); focusTop(); }, [focusTop]);

  // Is this program open for enrolment, and what does the backend charge?
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    // A slow API shouldn't trap people on a spinner: after the timeout we let them continue.
    const timer = setTimeout(() => controller.abort(), AVAILABILITY_TIMEOUT_MS);
    checkProgramAvailability(program.code, controller.signal)
      .then(result => { if (active) setAvailability(result); })
      .catch(() => { if (active) setAvailability({ state: "unknown" }); });
    return () => { active = false; controller.abort(); clearTimeout(timer); };
  }, [program.code]);

  function choosePlan(id: string) {
    setPlanId(id);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("plan", id);
      window.history.replaceState(window.history.state, "", url);
    } catch { /* cosmetic only */ }
  }

  async function submitDetails(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (submitting) return;
    const form = formEvent.currentTarget;
    const data = new FormData(form);
    const missing = validateRequiredAnswers(program.questions, data);
    if (missing) { setSubmitError(missing); return; }

    const firstName = String(data.get("firstName") ?? "").trim();
    const lastName = String(data.get("lastName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phoneNumber = String(data.get("phoneNumber") ?? "").replace(/[\s()-]/g, "");

    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await registerApplication({
        fullname: `${firstName} ${lastName}`.trim(),
        email,
        phoneNumber,
        programCode: program.code,
        ...(plan.paymentPlanId ? { paymentPlanId: plan.paymentPlanId } : { useInstallments: plan.kind === "installment" }),
        responses: [
          { category: "TRACK_SELECTION", question: "Selected payment plan", response: planSummary(plan, person) },
          ...buildResponses(data, program.questions),
        ],
      });
      if (!result.applicationId) throw new Error("");
      // Payment happens on the shared checkout screen, the same for every program.
      router.push(`/checkout?program=${encodeURIComponent(program.code)}&currency=${encodeURIComponent(currency.code)}&id=${encodeURIComponent(result.applicationId)}`);
      return; // keep the button busy while the payment screen loads
    } catch (err) {
      setSubmitError(userMessage(err, "We couldn't submit your details. Please check them and try again."));
      setSubmitting(false);
    }
  }

  const dueToday = quote.dueTodayNgn;
  const blocked = availability.state === "closed" || dueToday == null;
  const startDate = availability.state === "open" && availability.startsAt ? formatStart(availability.startsAt) : null;

  const contactCta = <Link className={styles.back} href={program.contactHref}>Talk to our team</Link>;

  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="checkout-title">
        <header className={styles.header}>
          <div><p>STEP {step} OF {titles.length}</p><h1 id="checkout-title" ref={heading} tabIndex={-1}>{titles[step - 1]}</h1></div>
          <ol className={styles.progress} aria-label="Checkout progress">{titles.map((title, index) => <li key={title} aria-current={index + 1 === step ? "step" : undefined} className={index + 1 === step ? styles.active : ""}><span className="sr-only">{title}</span></li>)}</ol>
        </header>

        {step === 1 && <div className={styles.body}>
          <div className={styles.event}>
            <p className={styles.eyebrow}>SELECTED PROGRAM</p>
            <h2>{program.title.toUpperCase()}</h2><p className={styles.subtitle}>{program.subtitle}</p>
            <div className={styles.eventDetails}>
              {startDate && <span><CalendarDays /> Starts {startDate}</span>}
              <span><Clock3 /> {program.duration}</span>
              <span><MapPin /> {program.format}</span>
              {person && <span><UserRound /> {program.personLabel ?? "With"}: {person}</span>}
            </div>
          </div>

          {availability.state === "checking" && <p className={`${styles.notice} ${local.gap}`} role="status"><Loader2 className={styles.spinner} size={16} aria-hidden="true" /> Checking enrolment availability…</p>}
          {availability.state === "closed" && <div className={`${styles.notice} ${local.gap}`} role="status">
            <p><strong>Online enrolment for this program isn&apos;t open yet.</strong> Our team can answer your questions and reserve your place for the next cohort.</p>
            <div className={local.inlineActions}>{contactCta}<Link className={local.textLink} href={program.landingPath}>Back to program page</Link></div>
          </div>}

          {availability.state !== "closed" && <>
            {plans.length > 1 && <fieldset className={local.plans}>
              <legend>Choose your plan</legend>
              {plans.map(option => <label key={option.id} className={`${local.plan} ${option.id === plan.id ? local.planSelected : ""}`}>
                <input type="radio" name="plan" value={option.id} checked={option.id === plan.id} onChange={() => choosePlan(option.id)} />
                <span className={local.planCopy}><strong>{option.label}</strong><span>{option.detail}</span></span>
                <span className={local.planPrice}>{option.kind === "installment" ? <>{formatLive(quotePlan(program, option, availability).dueTodayNgn ?? option.amountNgn)}<small>{option.payments ? ` × ${option.payments}` : " today"}</small></> : formatLive(option.kind === "full" ? quotePlan(program, option, availability).dueTodayNgn ?? option.amountNgn : option.amountNgn)}</span>
              </label>)}
            </fieldset>}
            {plans.length === 1 && <div className={styles.ticket}><div><h2>{plan.label}</h2><p>{plan.detail}</p></div></div>}

            {plan.kind === "product" && dueToday == null && availability.state === "open" && <div className={`${styles.notice} ${local.gap}`} role="status">
              <p><strong>{plan.label} can&apos;t be booked online yet.</strong> Message our team and we&apos;ll set it up with you{person ? ` and ${person}` : ""}.</p>
              <div className={local.inlineActions}>{contactCta}</div>
            </div>}

            {dueToday != null && <>
              <div className={styles.breakdown}>
                <div className={styles.currency}>
                  <label className={local.currencySelect}>
                    <span className="sr-only">Payment currency</span>
                    <select value={currency.code} onChange={e => setCurrency(getCurrency(e.target.value))}>
                      {currencies.map(item => <option key={item.code} value={item.code}>{item.code === "NGN" ? "🇳🇬 " : ""}{item.code}</option>)}
                    </select>
                  </label>
                </div>
                <div><span>{plan.label}</span><strong>{formatLive(dueToday)}</strong></div>
                <div><span>Processing Fees</span><strong>{formatLive(0)}</strong></div>
              </div>
              <div className={styles.total} aria-live="polite"><h2>Total Due Today</h2><strong>{formatLive(dueToday)}</strong></div>
              {quote.note && <p className={local.planNote} role="note">{quote.note} <Link href={program.contactHref}>Talk to our team</Link></p>}
              {currency.code !== "NGN" && <p className={local.fxNote}>{rates.loading ? "Updating conversion…" : rates.isLive ? "Converted at today’s live rate." : "Estimated conversion."} The exact amount is confirmed on the payment step.</p>}
              {availability.state === "unknown" && <p className={local.fxNote}>We&apos;ll confirm availability and the final amount before you pay.</p>}
            </>}
          </>}

          <button className={styles.primary} disabled={availability.state === "checking" || blocked} onClick={() => go(2)}>CONTINUE TO YOUR DETAILS</button>
        </div>}

        {/* Kept mounted (hidden) so answers survive going back to the summary. */}
        <form className={`${styles.body} ${styles.form} ${local.mobileInputs}`} onSubmit={submitDetails} hidden={step !== 2}>
          <fieldset className={styles.fields} disabled={submitting}>
            <label htmlFor="firstName">First Name *<input id="firstName" name="firstName" required pattern=".*\S.*" autoComplete="given-name" placeholder="Blessing" maxLength={100} /></label>
            <label htmlFor="lastName">Last Name *<input id="lastName" name="lastName" required pattern=".*\S.*" autoComplete="family-name" placeholder="Okomor" maxLength={100} /></label>
            <label className={styles.full} htmlFor="email">Email Address *<input id="email" name="email" required type="email" autoComplete="email" inputMode="email" placeholder="blessing@example.com" maxLength={254} /></label>
            <label className={styles.full} htmlFor="phoneNumber">Phone Number (WhatsApp preferred) *
              <input id="phoneNumber" name="phoneNumber" required type="tel" inputMode="tel" autoComplete="tel" pattern="\+?[0-9][0-9 \(\)\-]{6,19}" title="Include your country code, e.g. +234 803 123 4567" placeholder="+234 803 123 4567" maxLength={24} />
            </label>
          </fieldset>
          {program.questions.length > 0 && <fieldset className={local.questions} disabled={submitting}>
            <legend>A few questions about you</legend>
            <SurveyQuestions questions={program.questions} />
          </fieldset>}
          {submitError && <p className={`${styles.notice} ${local.gap}`} role="alert">{submitError}</p>}
          <div className={styles.actions}>
            <button className={styles.back} type="button" disabled={submitting} onClick={() => go(1)}>Back</button>
            <button className={styles.primary} type="submit" disabled={submitting}>{submitting ? <><Loader2 className={styles.spinner} size={18} aria-hidden="true" />&nbsp;SAVING YOUR DETAILS…</> : "CONTINUE TO PAYMENT"}</button>
          </div>
        </form>

      </section>
    </div>
  );
}
