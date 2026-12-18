import { BookOpen } from "lucide-react";
import Heading from "./Heading";
import { learnToChips } from "./content";
import styles from "./apprenticeship.module.css";

export default function DoingTheWork() {
  return (
    <section className={styles.section} aria-labelledby="doing-title">
      <div className={styles.container}>
        <Heading id="doing-title" eyebrow="THIS IS NOT ANOTHER COURSE" large>An Apprenticeship Designed Around<br />Doing the Work.</Heading>
        <div className={styles.doingGrid}>
          <article className={styles.conceptCard}>
            <BookOpen size={24} strokeWidth={1.5} aria-hidden="true" />
            <h3>Learning the concepts</h3>
            <p>At ProductPointers, we believe professional growth requires more than understanding concepts. You need opportunities to apply your knowledge, work through challenges, receive feedback and learn from the experience.</p>
          </article>
          <article className={styles.applyCard}>
            <h3>Applying the knowledge</h3>
            <p>Through your selected track, you&apos;ll work on practical assignments and projects that reflect the responsibilities and challenges of your chosen discipline.</p>
            <hr />
            <h4>You&apos;ll learn to:</h4>
            <ul className={styles.chips}>{learnToChips.map(chip => <li key={chip}>{chip}</li>)}</ul>
          </article>
        </div>
        <p className={styles.goalBar}>The goal is not simply to complete another programme. It&apos;s to develop the confidence and practical evidence to show what you can do.</p>
      </div>
    </section>
  );
}
