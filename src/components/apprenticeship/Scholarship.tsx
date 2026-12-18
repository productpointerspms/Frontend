import Link from "next/link";
import { Check } from "lucide-react";
import Heading from "./Heading";
import { APPLY_HREF, scholarshipIncludes } from "./content";
import styles from "./apprenticeship.module.css";

const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

/** `fee` is the live PPIP scholarshipFee from the API; null when it couldn't be loaded. */
export default function Scholarship({ fee }: { fee: number | null }) {
  return (
    <section id="pricing" className={styles.section} aria-labelledby="pricing-title">
      <div className={styles.container}>
        <Heading id="pricing-title" eyebrow="YOUR SCHOLARSHIP OPPORTUNITY">Secure Your Scholarship Slot.</Heading>
        <p className={styles.lead} style={{ maxWidth: 760, marginTop: 16, fontSize: 16 }}>The ProductPointers Apprenticeship Programme is scholarship-supported, making practical learning and professional development more accessible to aspiring technology and digital professionals.</p>
        <article className={styles.priceCard} aria-label="Scholarship commitment fee">
          <small>SCHOLARSHIP COMMITMENT FEE</small>
          {fee !== null && <p className={styles.price}>{naira(fee)}</p>}
          <p className={styles.priceNote}>One-time payment to secure your scholarship slot.</p>
          <h3>Your apprenticeship experience includes:</h3>
          <ul className={styles.priceList}>{scholarshipIncludes.map(item => <li key={item}><span><Check size={9} strokeWidth={3} aria-hidden="true" /></span>{item}</li>)}</ul>
          <hr />
          <Link href={APPLY_HREF} className={styles.buttonYellow}>Apply for the Scholarship</Link>
        </article>
      </div>
    </section>
  );
}
