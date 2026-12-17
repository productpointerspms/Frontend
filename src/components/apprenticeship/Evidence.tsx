import Image from "next/image";
import Heading from "./Heading";
import { evidenceItems } from "./content";
import styles from "./apprenticeship.module.css";

export default function Evidence() {
  return (
    <section className={`${styles.section} ${styles.tinted}`} aria-labelledby="evidence-title">
      <div className={styles.container}>
        <Heading id="evidence-title" eyebrow="MORE THAN A CERTIFICATE" large>Leave With Evidence of What You Can Do.</Heading>
        <div className={styles.evidenceGrid}>
          <div className={styles.evidenceImage}><Image src="/images/apprenticeship/evidence-workspace.jpg" alt="" fill sizes="(max-width: 767px) 100vw, 630px" /></div>
          <div className={styles.evidenceCopy}>
            <p>By the end of your apprenticeship, you shouldn&apos;t just have completed another programme. You should have practical work you can point to, explain and demonstrate.</p>
            <p>Depending on your selected track and completed requirements, your experience will include:</p>
            <ol className={styles.numList}>{evidenceItems.map((item, index) => <li key={item}><span className={styles.numbered}>{String(index + 1).padStart(2, "0")}</span>{item}</li>)}</ol>
          </div>
        </div>
        <p className={styles.whiteBar}>You&apos;ll also receive a verifiable ProductPointers Certificate of Completion upon meeting the programme requirements.</p>
      </div>
    </section>
  );
}
