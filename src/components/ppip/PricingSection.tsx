import Link from "next/link";
import { Check } from "lucide-react";
import { bricolage } from "@/lib/fonts";
import styles from "./pricing.module.css";

const benefits = [
  "12 weeks hands-on Product Management apprenticeship",
  "LinkedIn & personal brand optimization",
  "Review sessions and assignments",
  "Individual & Group collaborations",
  "Product documentation, MVP planning & development",
  "2-week MVP build sprint & User testing",
  "Final Live Demo presentation",
  "Certificate of Participation",
  "Access to a single one-on-one session with a mentor",
  "Access to the ProductPointers Alumni community",
];

export default function PricingSection() {
  return (
    <section id="pricing" data-ppip-section="PricingSection" className={styles.section} aria-labelledby="ppip-pricing-title">
      <div className={styles.container}>
        <header className={styles.header}><h2 id="ppip-pricing-title" className={bricolage.className}>Fully funded scholarship</h2></header>
        <article className={styles.card} aria-label="What the PPIP scholarship includes">
          <ul className={styles.benefits}>{benefits.map(benefit => <li key={benefit}><span><Check size={9} strokeWidth={2.5} aria-hidden="true" /></span><p>{benefit}</p></li>)}</ul>
          <div className={styles.divider} />
          <Link href="/ppip/apply" className={styles.apply}>Apply for the Scholarship</Link>
        </article>
      </div>
    </section>
  );
}
