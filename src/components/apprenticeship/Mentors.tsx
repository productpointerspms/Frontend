"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, Linkedin } from "lucide-react";
import Heading from "./Heading";
import { mentors, supportItems } from "./content";
import styles from "./apprenticeship.module.css";

/** Mentors shown before "View More" (the button only appears once there are more than this). */
const INITIAL = 9;

export default function Mentors() {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? mentors : mentors.slice(0, INITIAL);

  return (
    <section className={styles.section} aria-labelledby="mentors-title">
      <div className={styles.container}>
        <Heading id="mentors-title" eyebrow="YOU WON'T FIGURE IT OUT ALONE" large>Get Feedback From People<br />Who Understand the Work.</Heading>
        <div className={styles.supportGrid}>
          <div>
            <p className={styles.lead}>Learning through practical experience comes with questions, challenges and moments when you need guidance.</p>
            <p className={styles.lead}>Throughout the apprenticeship, you&apos;ll receive structured support from experienced professionals who help you think through challenges, review your work and improve your approach.</p>
          </div>
          <div className={styles.supportBox}>
            <h3>Your experience includes:</h3>
            <ol>{supportItems.map((item, index) => <li key={item}><span className={styles.numbered}>{String(index + 1).padStart(2, "0")}</span>{item}</li>)}</ol>
          </div>
        </div>
        <p className={`${styles.eyebrow} ${styles.mentorsLabel}`}>PROGRAMME MENTORS</p>
        <ul id="apprenticeship-mentors" className={styles.mentorGrid}>
          {visible.map(mentor => (
            <li key={mentor.name} className={styles.mentorCard}>
              <div className={styles.mentorPhoto}><Image src={mentor.image} alt={mentor.name} fill sizes="(max-width: 767px) 50vw, 410px" style={{ objectPosition: mentor.imagePosition ?? "center 25%" }} /></div>
              <h3>{mentor.name}</h3>
              <p>{mentor.role}</p>
              <div className={styles.mentorMeta}>
                <span>{mentor.experience} Years of Experience</span>
                {mentor.linkedinUrl && <a href={mentor.linkedinUrl} target="_blank" rel="noopener noreferrer" className={styles.linkedin} aria-label={`${mentor.name} on LinkedIn`}><Linkedin size={13} fill="currentColor" aria-hidden="true" /></a>}
              </div>
            </li>
          ))}
        </ul>
        {mentors.length > INITIAL && (
          <div className={styles.viewMore}>
            <button type="button" onClick={() => setShowAll(value => !value)} aria-expanded={showAll} aria-controls="apprenticeship-mentors">
              {showAll ? "View Less" : "View More"} <ArrowRight size={16} aria-hidden="true" style={{ transform: showAll ? "rotate(-90deg)" : undefined }} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
