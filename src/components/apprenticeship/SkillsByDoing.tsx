import Heading from "./Heading";
import { tracks } from "./content";
import styles from "./apprenticeship.module.css";

const Dots = () => <div className={styles.mockDots}><i /><i /><i /></div>;

/** Decorative stack of work artefacts (brief, wireframe, code, analytics). */
function WorkArt() {
  return (
    <div className={styles.workArt} aria-hidden="true">
      <div className={`${styles.mockCard} ${styles.brief}`}>
        <Dots /><h4>Product brief</h4>
        <div className={styles.mockLineStrong} style={{ width: "92%" }} />
        {[100, 69, 90, 100, 38, 75].map((w, i) => <div key={i} className={styles.mockLine} style={{ width: `${w}%` }} />)}
      </div>
      <div className={`${styles.mockCard} ${styles.wireframe}`}>
        <Dots /><h4>Wireframe</h4>
        <div className={styles.wireBlock} /><div className={styles.wireBar} />
        <div className={styles.wireRow}><i /><i /><i /></div>
      </div>
      <div className={`${styles.mockCard} ${styles.codeEditor}`}>
        <Dots /><h4>Code editor</h4>
        {[{ w: 114, indent: 0 }, { w: 157, indent: 13 }, { w: 86, indent: 0 }, { w: 120, indent: 13 }].map((line, i) => <div key={i} className={styles.codeLine} style={{ width: line.w, marginLeft: line.indent }} />)}
      </div>
      <div className={`${styles.mockCard} ${styles.analytics}`}>
        <Dots /><h4>Analytics dashboard</h4>
        <div className={styles.bars}>{[24, 43, 33, 60, 50, 79, 64].map((h, i) => <i key={i} style={{ height: h }} />)}</div>
      </div>
    </div>
  );
}

export default function SkillsByDoing() {
  return (
    <section className={styles.section} style={{ paddingTop: 0 }} aria-labelledby="skills-title">
      <div className={styles.container}>
        <div className={`${styles.split} ${styles.skillsHead}`}>
          <div><Heading id="skills-title" eyebrow="THE WORK" large>Build the Skills by Doing the Work.</Heading></div>
          <p className={styles.lead}>Your apprenticeship experience is shaped by your selected track. You&apos;ll engage with practical activities that help you apply your knowledge and develop relevant professional skills.</p>
        </div>
        <WorkArt />
        <ol className={styles.skillList}>
          {tracks.map((track, index) => (
            <li key={track.slug} className={styles.skillItem}>
              <span className={styles.numbered}>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{track.slug === "digital-marketing" ? "Digital Marketing" : track.title}</h3>
                <ul>{track.activities.map(activity => <li key={activity}>{activity}</li>)}</ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
