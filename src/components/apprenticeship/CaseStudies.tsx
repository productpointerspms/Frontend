"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import Heading from "./Heading";
import { caseStudies, type CaseStudy } from "./content";
import styles from "./apprenticeship.module.css";

const thumbUrl = (id: string) => `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
const embedUrl = (id: string, muted: boolean) => `https://www.youtube.com/embed/${id}?autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&rel=0`;

/** Starts muted once half the player is on screen; clicking first plays with sound. */
function CaseStudyCard({ study }: { study: CaseStudy }) {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const player = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = player.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setPlaying(true); observer.disconnect(); }
    }, { threshold: 0.5 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <article>
      <div ref={player} className={styles.casePlayer}>
        {playing ? (
          <iframe src={embedUrl(study.videoId, muted)} title={study.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbUrl(study.videoId)} alt="" />
            <span className={styles.caseBadge}>{study.badge}</span>
            <button type="button" className={styles.casePlay} onClick={() => { setMuted(false); setPlaying(true); }} aria-label={`Play video: ${study.title}`}>
              <span><Play size={24} fill="currentColor" aria-hidden="true" /></span>
              <span className={styles.caseCredit}>{study.credit}</span>
            </button>
          </>
        )}
      </div>
      <div className={styles.caseBody}>
        <h3>{study.title}</h3>
        <p>{study.description}</p>
      </div>
    </article>
  );
}

export default function CaseStudies() {
  return (
    <section className={styles.section} aria-labelledby="cases-title">
      <div className={styles.container}>
        <div className={styles.split}>
          <div><Heading id="cases-title" eyebrow="SEE THE WORK">This Is What Happens When Learners Get the Chance to Do the Work.</Heading></div>
          <p className={`${styles.journeyAside} ${styles.splitAside}`}>Our apprentices don&apos;t just talk about Product Management. They research, question assumptions, identify real problems and build solutions backed by evidence.</p>
        </div>
        <div className={styles.caseGrid}>{caseStudies.map(study => <CaseStudyCard key={study.videoId} study={study} />)}</div>
      </div>
    </section>
  );
}
