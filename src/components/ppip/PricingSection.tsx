import Link from "next/link";
import { Check } from "lucide-react";
import { bricolage } from "@/lib/fonts";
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
  return (
    <section id="pricing" data-ppip-section="PricingSection" className={styles.section} aria-labelledby="ppip-pricing-title">
      <div className={styles.container}>
        <header className={styles.header}><p>Your scholarship opportunity</p><h2 id="ppip-pricing-title" className={bricolage.className}>Fully funded scholarship</h2></header>
        <article className={styles.card} aria-label="What the PPIP scholarship includes">
          <ul className={styles.benefits}>{benefits.map(benefit => <li key={benefit}><span><Check size={9} strokeWidth={2.5} aria-hidden="true" /></span><p>{benefit}</p></li>)}</ul>
          <div className={styles.divider} />
          <Link href="/ppip/apply" className={styles.apply}>Apply for the Scholarship</Link>
        </article>
      </div>
    </section>
  );
}
