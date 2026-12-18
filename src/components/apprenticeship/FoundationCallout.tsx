import Link from "next/link";
import { ArrowRight } from "lucide-react";
import styles from "./apprenticeship.module.css";

export default function FoundationCallout() {
  return (
    <section className={styles.section} aria-labelledby="foundation-title">
      <div className={styles.container}>
        <div className={styles.foundation}>
          <span className={`${styles.ring} ${styles.ring1}`} aria-hidden="true" />
          <span className={`${styles.ring} ${styles.ring2}`} aria-hidden="true" />
          <span className={`${styles.ring} ${styles.ring3}`} aria-hidden="true" />
          <div style={{ position: "relative" }}>
            <p className={styles.eyebrow}>DO YOU NEED TO BUILD YOUR FOUNDATION FIRST?</p>
            <h2 id="foundation-title" className={styles.h2}>Build Your Foundation Before Taking on Practical Work.</h2>
            <p>The apprenticeship is designed for people who have already developed foundational knowledge in their chosen discipline.</p>
            <p>If you&apos;re completely new to your selected track, we encourage you to build that foundation before applying.</p>
            <p>Explore the relevant foundational learning opportunities available through ProductPointers and prepare yourself to get the most out of the apprenticeship.</p>
          </div>
          <div className={styles.foundationAside}>
            <div><small>PRODUCTPOINTERS ACCELERATOR PROGRAMME</small><strong>Build the knowledge and confidence to take your next step in Product Management.</strong></div>
            <Link href="/accelerator" className={styles.buttonPink}>Explore PPAP <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
