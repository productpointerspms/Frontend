import Image from "next/image";
import { UserRound } from "lucide-react";
import Heading from "./Heading";
import styles from "./apprenticeship.module.css";

/** Decorative LinkedIn profile / portfolio / weekly update collage. */
function ProfileArt() {
  return (
    <div className={styles.profileArt} aria-hidden="true">
      <div className={styles.profileCard}>
        <div className={styles.profileHead}>LinkedIn profile</div>
        <span className={styles.profileAvatar}><UserRound size={26} /></span>
        <h4>Work &amp; milestones</h4>
        {[1, 2, 3, 4].map(i => <div key={i} className={styles.mockLine} />)}
      </div>
      <div className={styles.portfolioCard}>
        <h4>Project portfolio</h4>
        <div className={styles.portfolioPhoto}><Image src="/images/apprenticeship/portfolio-review.jpg" alt="" fill sizes="350px" /></div>
        <p>Case study</p>
      </div>
      <div className={styles.weeklyCard}>
        <h4>Weekly update</h4>
        <div className={styles.mockLine} style={{ width: "100%" }} /><div className={styles.mockLine} style={{ width: "80%" }} /><div className={styles.mockLine} style={{ width: "92%" }} />
      </div>
    </div>
  );
}

export default function Visibility() {
  return (
    <section className={`${styles.section} ${styles.visibility}`} aria-labelledby="visibility-title">
      <div className={`${styles.container} ${styles.visibilityGrid}`}>
        <div className={styles.visibilityCopy}>
          <Heading id="visibility-title" eyebrow="BUILD YOUR PROFESSIONAL VISIBILITY" large>Don&apos;t Just Do the Work. Learn to Communicate It.</Heading>
          <p>Your professional growth doesn&apos;t end with the work you complete. You also need to learn how to communicate your skills, thinking and contributions.</p>
          <p>Throughout the apprenticeship, you&apos;ll develop your professional visibility through compulsory weekly LinkedIn updates documenting your learning journey, practical work and milestones.</p>
          <p>You&apos;ll learn to communicate your progress, share relevant insights and gradually build a professional presence around the skills you&apos;re developing.</p>
          <p><strong>Because the ability to do the work matters. So does the ability to demonstrate it.</strong></p>
        </div>
        <ProfileArt />
      </div>
    </section>
  );
}
