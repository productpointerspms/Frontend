import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Heading from "./Heading";
import { trackApplyHref, tracks } from "./content";
import styles from "./apprenticeship.module.css";

export default function Tracks() {
  return (
    <section id="tracks" className={styles.section} aria-labelledby="tracks-title">
      <div className={styles.container}>
        <div className={styles.split}>
          <div><Heading id="tracks-title" eyebrow="FIND YOUR PATH" large>Choose the Track You Want to Build Experience In.</Heading></div>
          <div className={styles.splitAside}>
            <p className={styles.lead}>Your career journey is different from everyone else&apos;s. That&apos;s why the ProductPointers Apprenticeship Programme offers specialised learning tracks across technology and digital disciplines.</p>
            <p className={styles.lead}>Choose the area that aligns with your interests, foundational knowledge and career direction. You&apos;ll work through practical challenges relevant to your chosen discipline and develop evidence of what you can do.</p>
          </div>
        </div>
        <hr className={styles.rule} />
        <h3 className={styles.subhead}>Explore the Tracks</h3>
        <ul className={styles.trackGrid}>
          {tracks.map((track, index) => (
            <li key={track.slug} className={styles.trackCard}>
              <div className={styles.trackImage}><Image src={track.image} alt="" fill sizes="(max-width: 767px) 50vw, (max-width: 1199px) 45vw, 300px" /></div>
              <h3>{index + 1}. {track.title}</h3>
              <p>{track.description}</p>
              <Link href={trackApplyHref(track.slug)} className={styles.arrowLink} aria-label={`Apply now for the ${track.title} track`}>Apply Now <ArrowRight size={14} aria-hidden="true" /></Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
