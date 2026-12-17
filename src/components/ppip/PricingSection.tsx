"use client";

import Link from "next/link";
import { Check, ChevronUp } from "lucide-react";
import { bricolage } from "@/lib/fonts";
import { currencies, useLiveRates } from "@/lib/useLiveRates";
import styles from "./pricing.module.css";

const benefits = [
  "Work on a real product from discovery to launch",
  "Conduct user research, interviews and competitor analysis",
  "Develop product strategy, PRDs and roadmaps",
  "Collaborate with designers and software engineers",
  "Plan, build and test a Minimum Viable Product (MVP)",
  "Get weekly mentorship, feedback and milestone reviews",
  "Build individual evidence of your product skills and contributions",
  "Present your product in a final live demonstration",
  "Earn a verifiable ProductPointers Certificate of Completion",
  "Join the ProductPointers Alumni Community",
  "One personalised one-on-one session with The-Global'PM",
  "LinkedIn personal brand development through compulsory weekly sharing of your learning journey, product work and milestones.",
];

export default function PricingSection() {
  const { currency, setCurrency, formatLive, loading, error, isLive } = useLiveRates(30000);

  return (
    <section id="pricing" data-ppip-section="PricingSection" className={styles.section} aria-labelledby="ppip-pricing-title">
      <div className={styles.container}>
        <header className={styles.header}><p>Your scholarship opportunity</p><h2 id="ppip-pricing-title" className={bricolage.className}>Secure Your Scholarship Slot</h2></header>
        <article className={styles.card} aria-label="PPIP scholarship commitment fee">
          <span className={styles.badge}>Scholarship supported</span>
          <h3 className={styles.eyebrow}>Scholarship commitment fee</h3>
          <p className={`${bricolage.className} ${styles.price}`}>{formatLive(30000)}</p>
          <p className={styles.payment}>One-time payment to secure your scholarship slot</p>
          <div className={styles.currency}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://flagcdn.com/24x18/${currency.country}.png`} alt="" width={16} height={16} />
            <select aria-label="Payment currency" value={currency.code} onChange={event => { const selected = currencies.find(item => item.code === event.target.value); if (selected) setCurrency(selected); }}>
              {currencies.map(item => <option key={item.code} value={item.code}>{item.code}</option>)}
            </select>
            <ChevronUp size={12} aria-hidden="true" />
          </div>
          {currency.code !== "NGN" && <p className={styles.rateStatus} role="status">{loading ? "Updating conversion…" : isLive ? "Live exchange rate" : error ? "Estimated exchange rate" : "Converted price"}</p>}
          <ul className={styles.benefits}>{benefits.map(benefit => <li key={benefit}><span><Check size={9} strokeWidth={2.5} aria-hidden="true" /></span><p>{benefit}</p></li>)}</ul>
          <div className={styles.divider} />
          <Link href={`/apprenticeship/apply?plan=scholarship&currency=${currency.code}`} className={styles.apply}>Apply for the Scholarship</Link>
        </article>
      </div>
    </section>
  );
}
