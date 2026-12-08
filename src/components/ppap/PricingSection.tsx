"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
} from "lucide-react";

import { useLiveRates, currencies } from "@/lib/useLiveRates";
import { bricolage } from "@/lib/fonts";
import { checkoutHref, checkProgramAvailability, type Availability } from "@/lib/programCheckout";
import styles from "./pricing.module.css";

// Headings share the PPIP display face — variable weight covers 200-800.

type Currency = (typeof currencies)[number];

const Flag = ({ country }: { country: string }) => (
  <img
    src={`https://flagcdn.com/24x18/${country}.png`}
    alt=""
    width={20}
    height={15}
    className="h-auto w-5 shrink-0 rounded-sm"
  />
);

const plans = [
  {
    id: "tier-03",
    tier: "Full program fee",
    heading: "One time payment",
    amount: 255000,
    suffix: "",
    note: "Enjoy ₦40,000 savings with one upfront payment.",
    featured: true,
    features: [
      "Pay your full tuition upfront and get access to the complete 12-week PPAP experience. Includes:",
      "12 weeks of practical Product Management learning",
      "Practical assignments",
      "Capstone projects",
      "Product Management case studies",
      "Live classes & class recordings",
      "Certificate of completion",
      "Access to the alumni community",
      "Mentorship and guidance",
      "Career and portfolio development",
      "Public profile and personal brand building",
    ],
  },
  {
    id: "tier-02",
    tier: "Pay in 2 installments",
    heading: "Pay in 2 Installments",
    amount: 142500,
    suffix: "x2",
    note: "Enjoy ₦10,000 savings with two flexible payments.",
    features: [
      "Split your tuition into 2 payments",
      "Pay the final installment two weeks into the program",
      "Secure your spot and start learning",
    ],
  },
  {
    id: "tier-01",
    tier: "Pay in 3 installments",
    heading: "Pay in 3 Installments",
    amount: 98333,
    suffix: "x3",
    note: "Spread your investment over three payments.",
    features: [
      "Split your tuition into 3 flexible payments",
      "Start learning without paying the full amount upfront",
      "Secure your spot and pay in manageable installments",
    ],
  },
];

const CurrencySelector = ({
  currency,
  setCurrency,
  getLiveAmount,
  loading,
  dark = false,
}: {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  getLiveAmount: (currency: Currency) => string | null;
  loading: boolean;
  dark?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", close);

    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Select currency, currently ${currency.code}`}
        aria-expanded={open}
        onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}
        onClick={() => setOpen((prev) => !prev)}
        className={`
          flex items-center gap-2 rounded-full border px-3 py-[7px]
          text-[13px] font-medium transition
          ${
            dark
              ? "border-white/70 text-white hover:bg-white/10"
              : "border-[#1D1824] text-[#17131D] hover:bg-gray-50"
          }
        `}
      >
        <Flag country={currency.country} />

        {currency.code}

        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-1/2 top-full z-50 mt-2 max-h-[260px] w-[210px] -translate-x-1/2 overflow-y-auto rounded-xl border border-gray-200 bg-white py-2 shadow-xl">
          {currencies.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => {
                setCurrency(item);
                setOpen(false);
              }}
              className={`
                flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs
                ${
                  item.code === currency.code
                    ? "bg-[#5818D014] text-[#5818D0]"
                    : "text-gray-700 hover:bg-gray-50"
                }
              `}
            >
              <Flag country={item.country} />

              <div className="flex-1">
                <p className="font-semibold">{item.code}</p>

                {loading ? (
                  <p className="text-[10px] text-gray-400">Loading...</p>
                ) : (
                  <p className="text-[10px] text-gray-400">
                    {getLiveAmount(item)}
                  </p>
                )}
              </div>

              {item.code === currency.code && (
                <Check className="h-3.5 w-3.5 text-[#5818D0]" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/** Static plans overlaid with live backend pricing (get-by-code fee + payment plans). */
function useLivePlans() {
  const [availability, setAvailability] = useState<Availability>({ state: "checking" });
  useEffect(() => {
    const controller = new AbortController();
    checkProgramAvailability("PPAP", controller.signal).then(setAvailability).catch(() => {});
    return () => controller.abort();
  }, []);

  if (availability.state !== "open") return plans;
  const { feeNgn, paymentPlans } = availability;
  const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
  const planFor = (n: number) => paymentPlans.find((p) => p.numberOfInstallments === n);
  const totalOf = (n: number) => planFor(n)?.installments.reduce((sum, i) => sum + i.amountNgn, 0);
  // The pay-in-full plan's price is what checkout charges; program.fee is only a fallback.
  const fullAmount = planFor(1)?.installments[0]?.amountNgn ?? feeNgn;
  // Savings are measured against the dearest schedule (the plain tuition value).
  const listTotal = Math.max(totalOf(2) ?? 0, totalOf(3) ?? 0);

  return plans.map((plan) => {
    if (plan.id === "tier-03") {
      if (!fullAmount) return plan;
      const saving = listTotal - fullAmount;
      return { ...plan, amount: fullAmount, note: saving > 0 ? `Enjoy ${naira(saving)} savings with one upfront payment.` : "Pay once and get full access from day one." };
    }
    const count = plan.id === "tier-02" ? 2 : 3;
    const backend = planFor(count);
    if (!backend || backend.installments.length === 0) return plan;
    const saving = listTotal - (totalOf(count) ?? 0);
    return {
      ...plan,
      amount: backend.installments[0].amountNgn,
      note: saving > 0 ? `Enjoy ${naira(saving)} savings with ${count === 2 ? "two flexible" : `${count}`} payments.` : plan.note,
    };
  });
}

const PricingSection = () => {
  const livePlans = useLivePlans();
  const fullFee = livePlans.find((p) => p.id === "tier-03")?.amount ?? 255000;
  const { currency, setCurrency, formatLive, getLiveAmount, loading, error, isLive } = useLiveRates(fullFee);

  return (
    <section data-ppap-section="PricingSection" id="pricing" className={styles.section} aria-labelledby="ppap-pricing-title">
      <div className={styles.container}>
        <header className={styles.header}>
          <p>Invest in your growth</p>
          <h2 id="ppap-pricing-title" className={bricolage.className}>Choose the Payment Plan<br />That Works for You.</h2>
        </header>
        <div className={styles.table}>
          {livePlans.map(plan => (
            <article key={plan.id} className={`${styles.plan} ${plan.featured ? styles.featured : ""}`} aria-label={plan.tier}>
              {plan.featured && <span className={styles.bestValue}>Best Value</span>}
              <h3 className={styles.tier}>{plan.tier}</h3>
              <p className={styles.paymentType}>{plan.heading}</p>
              <p className={styles.price}><strong className={bricolage.className}>{formatLive(plan.amount)}</strong>{plan.suffix && <span>{plan.suffix}</span>}</p>
              <p className={styles.note}>{plan.note}</p>
              <div className={styles.currency}><CurrencySelector currency={currency} setCurrency={setCurrency} getLiveAmount={getLiveAmount} loading={loading} dark={plan.featured} /></div>
              <ul className={styles.features}>{plan.features.map(feature => <li key={feature}><span><Check size={9} strokeWidth={2.5} aria-hidden="true" /></span><p>{feature}</p></li>)}</ul>
              <div className={styles.divider} />
              <Link href={checkoutHref("ppap", { plan: plan.id, currency: currency.code })} className={styles.cta}>{plan.featured ? "Enroll Now" : "Choose this Plan"}</Link>
            </article>
          ))}
        </div>
        {currency.code !== "NGN" && <p className={styles.rateStatus} role="status">{loading ? "Updating currency conversion…" : isLive ? "Prices converted using live exchange rates." : error ? "Estimated conversion. Final payment details are confirmed during application." : "Prices shown in your selected currency."}</p>}
        <aside className={styles.scholarship} aria-labelledby="ppap-scholarship-support">
          <div><h3 id="ppap-scholarship-support" className={bricolage.className}>Looking for Scholarship Support?</h3><p>Scholarship opportunities may be available for eligible applicants. Check the scholarship page to see current opportunities and application details.</p></div>
          <Link href="/scholarships#available-scholarships" className={styles.scholarshipLink}>Apply for Scholarship</Link>
        </aside>
      </div>
    </section>
  );
};

export default PricingSection;
