import Image from "next/image";
import Heading from "./Heading";
import { industries } from "./content";
import styles from "./apprenticeship.module.css";

export default function Industries() {
  return (
    <section className={styles.section} style={{ paddingTop: 0 }} aria-labelledby="industries-title">
      <div className={styles.container}>
        <div className={styles.split}>
          <div><Heading id="industries-title" eyebrow="BUILDING ACROSS INDUSTRIES" large>Choose an Industry. Contribute to Building a Product.</Heading></div>
          <p className={`${styles.lead} ${styles.splitAside}`}>Every cohort brings together product teams working on opportunities across selected industries. You&apos;ll collaborate with professionals from different disciplines to explore problems, develop solutions and build products within a defined industry context.</p>
        </div>
        <ul className={styles.industryGrid}>
          {industries.map(industry => (
            <li key={industry.title} className={styles.industryCard}>
              <div className={styles.industryImage}><Image src={industry.image} alt="" fill sizes="(max-width: 767px) 100vw, 414px" /></div>
              <h3>{industry.title}</h3>
              <p>{industry.description}</p>
            </li>
          ))}
        </ul>
        <div className={styles.industryNote}>
          <strong>The aim is to build balanced teams where every participant can contribute meaningfully.</strong>
          <p>Your industry preference is considered during the application process. However, selecting an industry does not guarantee placement in that industry. Final allocation is based on your application assessment, interview performance, programme requirements and available team placements.</p>
        </div>
      </div>
    </section>
  );
}
