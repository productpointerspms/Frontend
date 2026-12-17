import { Check } from "lucide-react";
import Heading from "./Heading";
import { audienceItems } from "./content";
import styles from "./apprenticeship.module.css";

export default function ForYou() {
  return (
    <section className={`${styles.section} ${styles.tinted}`} aria-labelledby="for-you-title">
      <div className={`${styles.container} ${styles.split}`}>
        <div><Heading id="for-you-title" eyebrow="IS THE APPRENTICESHIP FOR YOU?">You&apos;ve Learned the Fundamentals. Now You&apos;re Ready to Practise.</Heading></div>
        <div>
          <p className={styles.audienceLabel}>THE PRODUCTPOINTERS APPRENTICESHIP PROGRAMME IS DESIGNED FOR PEOPLE WHO:</p>
          <ul className={styles.checks}>{audienceItems.map(item => <li key={item}><span><Check size={11} strokeWidth={2.5} aria-hidden="true" /></span>{item}</li>)}</ul>
          <div className={styles.pinkNote}>
            <strong>This is an apprenticeship for people who are ready to do the work, not just attend sessions.</strong>
            <p>Applicants are assessed against the readiness and foundational requirements of their selected track.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
