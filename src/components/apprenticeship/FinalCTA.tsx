import Image from "next/image";
import Link from "next/link";
import { APPLY_HREF } from "./content";
import styles from "./apprenticeship.module.css";

export default function FinalCTA() {
  return (
    <section id="apprenticeship-final-cta" aria-labelledby="final-cta-title">
      <div className={styles.finalWrap}>
        <div className={styles.finalPhoto}><Image src="/images/ppip/but.png" alt="ProductPointers community member in a pink ProductPointers shirt" fill sizes="(max-width: 767px) 100vw, 58vw" /></div>
        <div className={styles.finalCard}>
          <p className={styles.eyebrow}>READY TO DO THE WORK?</p>
          <h2 id="final-cta-title">Build the Experience Your Next Opportunity Will Ask You About.</h2>
          <p>Stop wondering how to gain practical experience in your chosen discipline. Start building it.</p>
          <p>Choose your track, work through practical challenges, receive guidance and develop evidence of what you can do.</p>
          <p>Your next step starts with one decision.</p>
          <Link href={APPLY_HREF} className={styles.buttonPink}>Apply for the Apprenticeship</Link>
        </div>
      </div>
    </section>
  );
}
