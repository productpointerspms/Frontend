"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, Check, Clock3, Loader2, MapPin, Minus, Plus, TicketPercent, X } from "lucide-react";
import {
  NETWORK_CHILL_EVENT_SLUG,
  EventApiError,
  errorMessage,
  formatMoney,
  getEvent,
  startEventCheckout,
  tierStatusLabel,
  validateDiscountCode,
  type DiscountQuote,
  type EventDetails,
} from "@/lib/event";
import styles from "@/components/checkout/checkout.module.css";

const titles = ["Ticket Information", "Ticket Summary"];

/**
 * Nigerian numbers may be typed 0801… or +234801…; anything else must start with "+" and a country code.
 * Returns the cleaned number to send, or an error message.
 */
function normalizePhone(input: string): { value: string } | { error: string } {
  const compact = input.replace(/[\s()-]/g, "");
  if (/^0[789][01]\d{8}$/.test(compact)) return { value: compact };
  if (/^\+\d{8,15}$/.test(compact)) return { value: compact };
  return { error: "Enter a Nigerian number like 0803 123 4567, or an international number starting with + and the country code." };
}

const discountLabel = (quote: DiscountQuote) =>
  quote.type === "PERCENT" ? `${quote.value}% off` : `${formatMoney(quote.value, quote.currency)} off`;

export default function EventCheckout() {
  const requestedPass = (useSearchParams().get("pass") ?? "").toLowerCase();
  const [event, setEvent] = useState<EventDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", tierId: "", specialRequests: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [discountCode, setDiscountCode] = useState("");
  const [discount, setDiscount] = useState<DiscountQuote | null>(null);
  // "invalid": the code was rejected (mark the field). "system": our side failed — the code may be fine.
  const [discountError, setDiscountError] = useState<{ message: string; kind: "invalid" | "system" } | null>(null);
  const [applyingDiscount, setApplyingDiscount] = useState(false);
  const discountRequest = useRef<AbortController | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelled = false;
    getEvent(NETWORK_CHILL_EVENT_SLUG)
      .then(data => {
        if (cancelled) return;
        setEvent(data);
        // Pre-select the card they clicked, if it's still on sale.
        const open = data.tiers.filter(t => t.status === "ON_SALE");
        const preselected = open.find(t => t.name.toLowerCase().includes(requestedPass)) ?? (requestedPass ? undefined : open[0]);
        setForm(previous => ({ ...previous, tierId: previous.tierId || preselected?.id || "" }));
      })
      .catch(err => { if (!cancelled) setLoadError(errorMessage(err, "We couldn't load ticket details right now.")); });
    return () => { cancelled = true; };
  }, [requestedPass]);

  useEffect(() => () => discountRequest.current?.abort(), []);

  const onSale = (event?.tiers ?? []).filter(t => t.status === "ON_SALE");
  const tier = event?.tiers.find(t => t.id === form.tierId) ?? null;
  const currency = tier?.currency ?? event?.currency ?? "NGN";
  const appliedDiscount = discount && tier && discount.tier.id === tier.id ? discount : null;
  const subtotal = appliedDiscount?.originalAmount ?? tier?.price ?? 0;
  const totalDue = appliedDiscount?.amount ?? tier?.price ?? 0;

  async function validate(code: string, tierId: string) {
    discountRequest.current?.abort();
    const controller = new AbortController();
    discountRequest.current = controller;
    setApplyingDiscount(true);
    setDiscountError(null);
    try {
      const quote = await validateDiscountCode(NETWORK_CHILL_EVENT_SLUG, code, controller.signal, tierId);
      if (controller.signal.aborted) return;
      setDiscount(quote);
      setDiscountCode(quote.code);
    } catch (err) {
      if (controller.signal.aborted) return;
      setDiscount(null);
      setDiscountError({
        message: errorMessage(err, "We couldn't apply this code right now. Please try again."),
        kind: err instanceof EventApiError && err.kind === "api" ? "invalid" : "system",
      });
    } finally {
      if (discountRequest.current === controller) {
        discountRequest.current = null;
        setApplyingDiscount(false);
      }
    }
  }

  function applyDiscount(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const code = discountCode.trim();
    if (!code || applyingDiscount || !tier) return;
    void validate(code, tier.id);
  }
  function removeDiscount() {
    discountRequest.current?.abort();
    setDiscount(null);
    setDiscountCode("");
    setDiscountError(null);
    setApplyingDiscount(false);
  }
  // The discount can differ per package, so a code applied to one is re-checked against the new choice.
  function changeTier(tierId: string) {
    setForm(previous => ({ ...previous, tierId }));
    if (appliedDiscount) void validate(appliedDiscount.code, tierId);
  }

  function go(next: number) {
    setStep(next);
    requestAnimationFrame(() => {
      heading.current?.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function continueToSummary(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const phone = normalizePhone(form.phone);
    if ("error" in phone) {
      setFieldErrors({ phoneNumber: phone.error });
      return;
    }
    setFieldErrors({});
    go(2);
  }

  async function pay() {
    if (submitting || !tier) return;
    const phone = normalizePhone(form.phone);
    if ("error" in phone) return go(1);
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await startEventCheckout(NETWORK_CHILL_EVENT_SLUG, {
        tierId: tier.id,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phoneNumber: phone.value,
        specialRequests: form.specialRequests.trim() || undefined,
        discountCode: appliedDiscount?.code || undefined,
      });
      // The buyer pays on Paystack's page and is sent back to /payment-status. Leave the button busy until the page unloads.
      window.location.href = result.paymentLink;
    } catch (err) {
      setSubmitting(false);
      if (err instanceof EventApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
        setSubmitError(err.message);
        return go(1);
      }
      setSubmitError(errorMessage(err, "We couldn't start your payment. Please try again in a moment."));
    }
  }

  const input = (name: "fullName" | "email" | "specialRequests") => ({
    id: name,
    name,
    value: form[name],
    "aria-invalid": fieldErrors[name] ? true : undefined,
    "aria-describedby": fieldErrors[name] ? `${name}-error` : undefined,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm(previous => ({ ...previous, [name]: e.target.value }));
      setFieldErrors(previous => ({ ...previous, [name]: "" }));
    },
  });
  const error = (name: string) => fieldErrors[name] ? <span id={`${name}-error`} role="alert" style={{ color: "#c0262d", fontWeight: 500 }}>{fieldErrors[name]}</span> : null;

  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="checkout-title">
        <header className={styles.header}>
          <div><p>STEP {step} OF 2</p><h1 id="checkout-title" ref={heading} tabIndex={-1}>{titles[step - 1]}</h1></div>
          <ol className={styles.progress} aria-label="Checkout progress">{titles.map((title, index) => <li key={title} aria-current={index + 1 === step ? "step" : undefined} className={index + 1 === step ? styles.active : ""}><span className="sr-only">{title}</span></li>)}</ol>
        </header>

        {!event && !loadError && <div className={styles.body}><p className={styles.notice} role="status">Loading ticket details…</p></div>}
        {loadError && <div className={styles.body}><p className={styles.notice} role="alert">{loadError} Please refresh the page or contact <a href="mailto:support@productpointers.com">support@productpointers.com</a>.</p></div>}

        {event && onSale.length === 0 && <div className={styles.body}>
          <div className={styles.notice} role="status">
            <p>Tickets aren&apos;t on sale right now.</p>
            <ul>{event.tiers.map(t => <li key={t.id}>{t.name}: {tierStatusLabel(t.status)}</li>)}</ul>
          </div>
        </div>}

        {event && onSale.length > 0 && step === 1 && <form className={`${styles.body} ${styles.form}`} onSubmit={continueToSummary}>
          <fieldset className={styles.fields}>
            <label className={styles.full} htmlFor="fullName">Full Name *<input {...input("fullName")} required pattern=".*\S.*" maxLength={200} autoComplete="name" placeholder="Blessing Okomor" />{error("fullName")}</label>
            <label className={styles.full} htmlFor="email">Email Address *<input {...input("email")} required type="email" autoComplete="email" placeholder="blessing@example.com" />{error("email")}</label>
            <label className={styles.full} htmlFor="phone">Phone Number *
              <input
                id="phone" name="phone" value={form.phone} required type="tel" autoComplete="tel" placeholder="0803 123 4567 or +44 7700 900123"
                aria-invalid={fieldErrors.phoneNumber ? true : undefined} aria-describedby={fieldErrors.phoneNumber ? "phoneNumber-error" : undefined}
                onChange={e => { setForm(previous => ({ ...previous, phone: e.target.value })); setFieldErrors(previous => ({ ...previous, phoneNumber: "" })); }}
              />
              {error("phoneNumber")}
            </label>
            <label className={styles.full} htmlFor="tierId">Selected Ticket Package *
              <select id="tierId" name="tierId" required value={form.tierId} onChange={e => changeTier(e.target.value)}>
                <option value="" disabled>Select a package</option>
                {onSale.map(t => <option key={t.id} value={t.id}>{t.name} - {formatMoney(t.price, t.currency)}</option>)}
              </select>
              {error("tierId")}
            </label>
            <label className={styles.full} htmlFor="specialRequests">T-Shirt Size / Special Requests (Optional)<textarea {...input("specialRequests")} rows={3} maxLength={500} placeholder="e.g. Size L, vegetarian meal" /></label>
          </fieldset>
          {submitError && <p className={styles.notice} role="alert">{submitError}</p>}
          <div className={styles.actions}><button className={styles.primary} type="submit" disabled={!form.tierId}>CONTINUE</button></div>
        </form>}

        {event && onSale.length > 0 && step === 2 && tier && <div className={styles.body}>
          <div className={styles.event}>
            <p className={styles.eyebrow}>SELECTED EVENT</p>
            <h2>{event.title.toUpperCase()}</h2><p className={styles.subtitle}>{event.subtitle ?? "Connect. Converse. Celebrate."}</p>
            <div className={styles.eventDetails}><span><CalendarDays /> Saturday, 12 December 2026</span><span><Clock3 /> Arrival 11:00 AM – 12:00 PM</span><span><MapPin /> {event.venue}</span></div>
          </div>
          <div className={styles.ticket}>
            <div><h2>{tier.name}</h2><p>{tier.description || "Individual registration ticket"}</p></div>
            {/* One ticket per checkout: everyone buys with their own email so the door list is by name. */}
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
                id="discount-code" name="discountCode" value={discountCode}
                onChange={e => { setDiscountCode(e.target.value); setDiscountError(null); }}
                placeholder="Enter discount code"
                aria-describedby={`discount-hint${discountError ? " discount-message" : ""}`}
                aria-invalid={discountError?.kind === "invalid" ? true : undefined}
                readOnly={applyingDiscount} maxLength={50} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go"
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
          {submitError && <p className={styles.notice} role="alert">{submitError}</p>}
          <div className={styles.actions}>
            <button className={styles.back} type="button" disabled={submitting} onClick={() => go(1)}>Back</button>
            <button className={styles.primary} type="button" disabled={submitting || applyingDiscount} onClick={pay}>{submitting ? "OPENING PAYMENT…" : "PROCEED TO PAYMENT"}</button>
          </div>
        </div>}
      </section>
    </div>
  );
}
