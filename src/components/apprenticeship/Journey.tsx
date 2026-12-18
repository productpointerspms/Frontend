import Heading from "./Heading";
import { phases } from "./content";
import styles from "./apprenticeship.module.css";

export default function Journey() {
  return (
    <section className={`${styles.section} ${styles.tinted}`} aria-labelledby="journey-title">
      <div className={styles.container}>
        <div className={styles.split}>
          <div><Heading id="journey-title" eyebrow="YOUR APPRENTICESHIP EXPERIENCE">12 Weeks. One Structured Path to Building Practical Experience.</Heading></div>
          <p className={`${styles.journeyAside} ${styles.splitAside}`}>Your apprenticeship takes you through a structured learning and application journey. Each phase builds on the previous one, helping you move from understanding the work to completing and presenting practical deliverables.</p>
        </div>
        <ol className={styles.phaseGrid}>
          {phases.map(phase => <li key={phase.step} className={styles.phase}><span>{phase.step}</span><h3>{phase.title}</h3><p>{phase.description}</p></li>)}
        </ol>
      </div>
    </section>
  );
}
