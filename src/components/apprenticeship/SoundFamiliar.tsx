import Image from "next/image";
import Heading from "./Heading";
import { familiarQuestions } from "./content";
import styles from "./apprenticeship.module.css";

export default function SoundFamiliar() {
  return (
    <section className={styles.tinted} aria-labelledby="familiar-title">
      <div className={`${styles.container} ${styles.familiar}`}>
        <div className={styles.familiarCopy}>
          <Heading id="familiar-title" eyebrow="SOUND FAMILIAR?">You&apos;ve Learned the Skills. Now You Need the Experience to Show for It.</Heading>
          <p className={styles.lead}>You&apos;ve taken courses. Learned the frameworks. Completed assignments. Maybe you&apos;ve even earned a few certifications.</p>
          <p className={styles.lead}>But when an opportunity comes, the questions become:</p>
          <p className={styles.lead}>And that&apos;s where many aspiring professionals get stuck.</p>
          <p className={styles.lead}>Not necessarily because they haven&apos;t learned the skills, but because they haven&apos;t had enough opportunities to apply them.</p>
          <p className={styles.callout}>The ProductPointers Apprenticeship Programme gives you the opportunity to move beyond learning and start doing the work.</p>
        </div>
        <div className={styles.familiarArt}>
          <ul className={styles.bubbles} aria-label="The questions">
            {familiarQuestions.map(question => <li key={question} className={styles.bubble}>{question}</li>)}
          </ul>
          <div className={styles.familiarVisual}>
            <div className={styles.familiarCircle} aria-hidden="true" />
            <div className={styles.familiarPerson}><Image src="/images/ppip/opp.png" alt="" fill sizes="(max-width: 767px) 100vw, 520px" /></div>
          </div>
        </div>
      </div>
    </section>
  );
}
