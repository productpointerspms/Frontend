import Heading from "./Heading";
import { glance, howItWorks } from "./content";
import styles from "./apprenticeship.module.css";

export default function ProgrammeDetails() {
  return (
    <section className={styles.section} aria-labelledby="details-title">
      <div className={styles.container}>
        <div className={styles.detailsRow}>
          <div><Heading id="details-title" eyebrow="PROGRAMME DETAILS">An Apprenticeship Built Around Real Product Development.</Heading></div>
          <div className={styles.detailsIntro}>
            <p>The ProductPointers Apprenticeship Programme brings together aspiring technology and digital professionals to work as cross-functional teams, taking product opportunities from discovery to development, testing and market introduction.</p>
            <p>Rather than learning in isolation, participants contribute to a shared product while developing practical competence within their selected professional track.</p>
          </div>
        </div>
        <div className={`${styles.detailsRow} ${styles.glanceRow}`}>
          <h3 id="glance-title" className={styles.detailsSubhead}>Programme at a Glance</h3>
          <table className={styles.glance} aria-labelledby="glance-title">
            <tbody>{glance.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody>
          </table>
        </div>
        <h3 className={styles.detailsSubhead}>How the Apprenticeship Works</h3>
        <ol className={styles.howGrid}>
          {howItWorks.map((step, index) => <li key={step.title} className={styles.howStep}><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><h4>{step.title}</h4><p>{step.description}</p></li>)}
        </ol>
      </div>
    </section>
  );
}
