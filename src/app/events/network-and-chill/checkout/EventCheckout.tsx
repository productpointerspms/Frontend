"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { openPaystack, PaystackError } from "@/lib/paystack";
import { CalendarDays, Clock3, MapPin, Check, Mail, ArrowRight, Loader2, TicketPercent, Minus, Plus, X } from "lucide-react";
import {
  ATTENDEE_ROLES,
  NETWORK_CHILL_EVENT_SLUG,
  tierStatusLabel,
  formatMoney,
  getEvent,
  getTicketStatus,
  startEventCheckout,
  validateDiscountCode,
  errorMessage,
  EventApiError,
  type CheckoutResult,
  type DiscountQuote,
  type EventDetails,
  type TicketStatusResult,
} from "@/lib/event";
import styles from "@/components/checkout/checkout.module.css";

const PASS_KEYWORDS: Record<string, string> = { experience: "experience", community: "community", growth: "growth" };
const titles = ["Ticket Summary", "Attendee Information", "Registration Confirmed"];

/** Keeps only the national number: drops anything that isn't a digit, a pasted 234 country code and the trunk 0. */
function nationalNumber(input: string): string {
  const digits = input.replace(/\D/g, "");
  return (digits.startsWith("234") && digits.length > 10 ? digits.slice(3) : digits).replace(/^0/, "").slice(0, 10);
}
const toNigerianE164 = (input: string) => `+234${nationalNumber(input)}`;

function discountLabel(quote: DiscountQuote): string {
  return quote.type === "PERCENT" ? `${quote.value}% off` : `${formatMoney(quote.value, quote.currency)} off`;
}

export default function EventCheckout() {
  const requestedPass = PASS_KEYWORDS[useSearchParams().get("pass") ?? ""];
  const [selectedTierId, setSelectedTierId] = useState<string | null>(null);
  const [event, setEvent] = useState<EventDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [discountCode, setDiscountCode] = useState("");
  const [discount, setDiscount] = useState<DiscountQuote | null>(null);
  // "invalid": the code itself was rejected (mark the field). "system": our side failed — the code may be fine.
  const [discountError, setDiscountError] = useState<{ message: string; kind: "invalid" | "system" } | null>(null);
  const [applyingDiscount, setApplyingDiscount] = useState(false);
  const discountRequest = useRef<AbortController | null>(null);
  const [attendee, setAttendee] = useState({ firstName: "", lastName: "", email: "", phone: "", role: "", company: "", linkedin: "", expectations: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutResult | null>(null);
  const [confirmed, setConfirmed] = useState<TicketStatusResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationAttempt, setVerificationAttempt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelled = false;
    getEvent(NETWORK_CHILL_EVENT_SLUG)
      .then(data => { if (!cancelled) setEvent(data); })
      .catch(err => { if (!cancelled) setLoadError(errorMessage(err, "We couldn't load ticket details right now.")); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!checkout || confirmed) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    setVerifying(true);
    setVerificationMessage("Waiting for payment confirmation. Complete payment in the Paystack popup.");
    async function verify() {
      try {
        const status = await getTicketStatus(checkout!.reference);
        if (cancelled) return;
        if (status.status === "PAID") {
          setConfirmed(status);
          setVerifying(false);
          setStep(3);
          requestAnimationFrame(() => {
            heading.current?.focus();
            window.scrollTo({ top: 0, behavior: "smooth" });
          });
          return;
        }
        if (["FAILED", "CANCELLED", "EXPIRED"].includes(status.status)) {
          setVerifying(false);
          setVerificationMessage("Payment has not been completed. Contact support with your reference if you were charged.");
          return;
        }
      } catch {
        if (cancelled) return;
        setVerificationMessage("We could not confirm your payment yet. If you were charged, check again before making another payment.");
      }
      if (cancelled) return;
      attempts += 1;
      if (attempts >= 40) {
        setVerifying(false);
        setVerificationMessage("Payment confirmation is taking longer than expected. If you have paid, check the status again. Please do not pay twice.");
        return;
      }
      timer = setTimeout(verify, 3000);
    }
    void verify();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [checkout, confirmed, verificationAttempt]);

  useEffect(() => () => discountRequest.current?.abort(), []);

  const available = (event?.tiers ?? []).filter(t => t.status === "ON_SALE" || t.id === event?.activeTier?.id);
  const preferred = selectedTierId
    ? available.find(t => t.id === selectedTierId)
    : requestedPass ? available.find(t => t.name.toLowerCase().includes(requestedPass)) : undefined;
  const tier = preferred ?? event?.activeTier ?? available[0] ?? null;
  const currency = tier?.currency ?? event?.currency ?? "NGN";
  // A quote only counts while it's for the tier on sale; if the tier rolled over, fall back to full price.
  const appliedDiscount = discount && tier && discount.tier.id === tier.id ? discount : null;
  const subtotal = appliedDiscount?.originalAmount ?? tier?.price ?? 0;
  const totalDue = appliedDiscount?.amount ?? tier?.price ?? 0;

  async function applyDiscount(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const code = discountCode.trim();
    if (!code || applyingDiscount) return;
    discountRequest.current?.abort();
    const controller = new AbortController();
    discountRequest.current = controller;
    setApplyingDiscount(true);
    setDiscountError(null);
    try {
      const quote = await validateDiscountCode(NETWORK_CHILL_EVENT_SLUG, code, controller.signal);
      if (controller.signal.aborted) return;
      setDiscount(quote);
      setDiscountCode(quote.code);
    } catch (err) {
      if (controller.signal.aborted) return;
      setDiscount(null);
      const invalid = err instanceof EventApiError && err.kind === "api";
      setDiscountError({
        message: errorMessage(err, "We couldn't apply this code right now. Please try again."),
        kind: invalid ? "invalid" : "system",
      });
    } finally {
      if (discountRequest.current === controller) {
        discountRequest.current = null;
        setApplyingDiscount(false);
      }
    }
  }
  function removeDiscount() {
    discountRequest.current?.abort();
    setDiscount(null);
    setDiscountCode("");
    setDiscountError(null);
    setApplyingDiscount(false);
  }

  function go(next: number) {
    setStep(next);
    requestAnimationFrame(() => {
      heading.current?.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = checkout ?? await startEventCheckout(NETWORK_CHILL_EVENT_SLUG, {
        firstName: attendee.firstName.trim(),
        lastName: attendee.lastName.trim(),
        email: attendee.email.trim(),
        phoneNumber: toNigerianE164(attendee.phone),
        currentRole: attendee.role,
        company: attendee.company.trim() || undefined,
        linkedInProfile: attendee.linkedin.trim() || undefined,
        expectations: attendee.expectations.trim() || undefined,
        discountCode: appliedDiscount?.code || undefined,
        tierId: tier?.id,
      });
      setCheckout(result);
      await openPaystack(result.paymentLink);
      setSubmitting(false);
    } catch (err) {
      setSubmitError(err instanceof PaystackError ? err.message : errorMessage(err, "We couldn't open the payment window. Please try again."));
      setSubmitting(false);
    }
  }
  const field = (name: keyof typeof attendee) => ({
    id: name,
    name,
    value: attendee[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setAttendee(previous => ({ ...previous, [name]: event.target.value })),
  });

  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="checkout-title">
        <header className={styles.header}>
          <div><p>STEP {step} OF 3</p><h1 id="checkout-title" ref={heading} tabIndex={-1}>{titles[step - 1]}</h1></div>
          <ol className={styles.progress} aria-label="Checkout progress">{titles.map((title, index) => <li key={title} aria-current={index + 1 === step ? "step" : undefined} className={index + 1 === step ? styles.active : ""}><span className="sr-only">{title}</span></li>)}</ol>
        </header>
        {step === 1 && <div className={styles.body}>
          <div className={styles.event}>
            <p className={styles.eyebrow}>SELECTED EVENT</p>
            <h2>{(event?.title ?? "Network & Chill").toUpperCase()}</h2><p className={styles.subtitle}>{event?.subtitle ?? "Connect. Converse. Celebrate."}</p>
            <div className={styles.eventDetails}><span><CalendarDays /> Saturday, 12 December 2026</span><span><Clock3 /> Arrival 11:00 AM – 12:00 PM</span><span><MapPin /> {event?.venue ?? "JJT Park, Alausa, Ikeja, Lagos"}</span></div>
          </div>
          {!event && !loadError && <p className={styles.notice} role="status">Loading ticket details…</p>}
          {loadError && <p className={styles.notice} role="alert">We couldn&apos;t load ticket details right now. Please refresh the page or contact <a href="mailto:support@productpointers.com">support@productpointers.com</a>.</p>}
          {event && !tier && <div className={styles.notice} role="status">
            <p>Tickets aren&apos;t on sale right now.</p>
            <ul>{event.tiers.map(t => <li key={t.id}>{t.name}: {tierStatusLabel(t.status)}</li>)}</ul>
          </div>}
          {tier && <>
            {available.length > 1 && <div role="radiogroup" aria-label="Choose your pass" className={styles.ticketChoices}>
              {available.map(t => <button key={t.id} type="button" role="radio" aria-checked={t.id === tier.id} className={t.id === tier.id ? styles.choiceActive : ""} onClick={() => { setSelectedTierId(t.id); removeDiscount(); }}><strong>{t.name}</strong><span>{formatMoney(t.price, t.currency)}</span></button>)}
            </div>}
            <div className={styles.ticket}>
              <div><h2>{tier.name}</h2><p>{tier.description || "Individual registration ticket"}</p></div>
              <div className={styles.quantity} role="group" aria-label="Ticket quantity: one ticket per checkout">
                <button type="button" disabled aria-label="Decrease ticket quantity"><Minus size={12} aria-hidden="true" /></button>
                <span>1</span>
                <button type="button" disabled aria-label="Increase ticket quantity"><Plus size={12} aria-hidden="true" /></button>
              </div>
            </div>
            <form className={styles.discount} onSubmit={applyDiscount} noValidate>
              <TicketPercent className={styles.discountIcon} size={52} strokeWidth={2.5} aria-hidden="true" />
              <div className={styles.discountCopy}><label htmlFor="discount-code">Have a discount code?</label><p id="discount-hint">Enter the code you received from the ProductPointers team or a community partner.</p></div>
              {appliedDiscount ? <>
                <p className={styles.discountApplied} id="discount-message" role="status">
                  <Check size={16} strokeWidth={3} aria-hidden="true" /><span><strong>{appliedDiscount.code}</strong> applied · {discountLabel(appliedDiscount)}</span>
                </p>
                <button type="button" onClick={removeDiscount} aria-label={`Remove discount code ${appliedDiscount.code}`}><X size={14} aria-hidden="true" /> Remove</button>
              </> : <>
                <input
                  id="discount-code"
                  name="discountCode"
                  value={discountCode}
                  onChange={e => { setDiscountCode(e.target.value); setDiscountError(null); }}
                  placeholder="Enter discount code"
                  aria-describedby={`discount-hint${discountError ? " discount-message" : ""}`}
                  aria-invalid={discountError?.kind === "invalid" ? true : undefined}
                  readOnly={applyingDiscount}
                  maxLength={64}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="go"
                />
                <button type="submit" disabled={!discountCode.trim() || applyingDiscount} aria-busy={applyingDiscount}>
                  {applyingDiscount ? <><Loader2 className={styles.spinner} size={14} aria-hidden="true" /> Applying…</> : "Apply Code"}
                </button>
              </>}
            </form>
            {discountError && !appliedDiscount && <p id="discount-message" className={`${styles.discountMessage} ${discountError.kind === "invalid" ? styles.discountError : ""}`} role="alert">{discountError.message}</p>}
            <div className={styles.breakdown}>
              <div className={styles.currency}><span>{currency === "NGN" ? "🇳🇬 " : ""}{currency}</span></div>
              <div><span>{tier.name}</span><strong>{formatMoney(subtotal, currency)}</strong></div>
              {appliedDiscount && <div className={styles.discountLine}><span>Discount ({appliedDiscount.code})</span><strong>−{formatMoney(appliedDiscount.discountAmount, currency)}</strong></div>}
              <div><span>Processing Fees</span><strong>{formatMoney(0, currency)}</strong></div>
            </div>
            <div className={styles.total} aria-live="polite">
              <h2>Total Due</h2>
              <strong>{appliedDiscount && <s className={styles.was}><span className="sr-only">Was </span>{formatMoney(subtotal, currency)}</s>}{formatMoney(totalDue, currency)}</strong>
            </div>
          </>}
          <button className={styles.primary} disabled={!tier} onClick={() => go(2)}>CONTINUE</button>
        </div>}
        {step === 2 && <form className={`${styles.body} ${styles.form}`} onSubmit={submit}>
          <fieldset className={styles.fields} disabled={submitting || !!checkout}>
            <label htmlFor="firstName">First Name *<input {...field("firstName")} required pattern=".*\S.*" autoComplete="given-name" placeholder="Blessing" maxLength={100} /></label>
            <label htmlFor="lastName">Last Name *<input {...field("lastName")} required pattern=".*\S.*" autoComplete="family-name" placeholder="Okomor" maxLength={100} /></label>
            <label className={styles.full} htmlFor="email">Email Address *<input {...field("email")} required type="email" autoComplete="email" placeholder="blessing@example.com" /></label>
            <label className={styles.full} htmlFor="phone">Phone Number *
              <span className={styles.phone}>
                <span className={styles.dialCode} aria-hidden="true">🇳🇬 +234</span>
                <input {...field("phone")} onChange={e => setAttendee(previous => ({ ...previous, phone: nationalNumber(e.target.value) }))} required type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[789][01][0-9]{8}" title="Enter your 10-digit Nigerian number, e.g. 803 123 4567" aria-describedby="phone-hint" placeholder="803 123 4567" />
              </span>
              <span id="phone-hint" className="sr-only">Nigerian number; +234 is added for you</span>
            </label>
            <label htmlFor="role">Current Role *<select {...field("role")} required><option value="" disabled>Select your role</option>{ATTENDEE_ROLES.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
            <label htmlFor="company">Company / Organisation<input {...field("company")} autoComplete="organization" placeholder="e.g. Mainstack or N/A" /></label>
            <label className={styles.full} htmlFor="linkedin">LinkedIn Profile URL (Optional)<input {...field("linkedin")} type="url" placeholder="https://www.linkedin.com/yourname" /></label>
            <label className={styles.full} htmlFor="expectations">What are your expectations for the event?<textarea {...field("expectations")} placeholder="What would you like to learn or achieve at Network & Chill" rows={4} maxLength={2000} /></label>
          </fieldset>
          {checkout && <div className={styles.notice} role="status"><p>{verifying && <Loader2 className={styles.spinner} size={16} />} {verificationMessage}</p><p className={styles.reference}>Amount: {formatMoney(checkout.amount, checkout.currency)}{checkout.discountCode ? ` (code ${checkout.discountCode} applied)` : ""} · Reference: {checkout.reference}</p>{!verifying && <button type="button" className={styles.back} onClick={() => setVerificationAttempt(value => value + 1)}>Check payment status</button>}</div>}
          {submitError && <p className={styles.notice} role="alert">{submitError}</p>}
          <div className={styles.actions}><button className={styles.back} type="button" disabled={submitting || !!checkout} onClick={() => go(1)}>Back</button><button className={styles.primary} type="submit" disabled={submitting}>{submitting ? "OPENING PAYMENT…" : checkout ? "REOPEN PAYSTACK CHECKOUT" : "CONTINUE TO PAYMENT"}</button></div>
        </form>}
        {step === 3 && checkout && confirmed && <div className={`${styles.body} ${styles.success}`}>
          <div className={styles.successIcon}><Check size={38} strokeWidth={2.5} aria-hidden="true" /></div>
          <p className={styles.eyebrow}>YOU’RE ON THE LIST</p>
          <h2>See you at Network & Chill.</h2>
          <p className={styles.successIntro}>Thank you, {attendee.firstName}! Your payment is confirmed and your place at Network & Chill is secured.</p>
          <div className={styles.emailNote}><Mail size={24} aria-hidden="true" /><div><h3>Keep an eye on your inbox</h3><p>Registration email: <strong>{attendee.email}</strong></p><p>Check your inbox and spam folder for your ticket and joining details. If they haven’t arrived, contact our team with your reference below.</p></div></div>
          <dl className={styles.receipt}>
            <div><dt>Event</dt><dd>{confirmed.eventTitle}</dd></div>
            <div><dt>Ticket</dt><dd>{confirmed.tierName}</dd></div>
            <div><dt>Amount paid</dt><dd>{formatMoney(confirmed.amount, confirmed.currency)}</dd></div>
            <div><dt>Payment reference</dt><dd>{confirmed.reference}</dd></div>
          </dl>
          <Link className={styles.primary} href="/events/network-and-chill">BACK TO THE EVENT <ArrowRight size={20} aria-hidden="true" /></Link>
          <p className={styles.support}>Need a hand? <a href="mailto:support@productpointers.com">Contact support</a></p>
        </div>}
      </section>
    </div>
  );
}
