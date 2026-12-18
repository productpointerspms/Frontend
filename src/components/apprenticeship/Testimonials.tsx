"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Heading from "./Heading";
import { testimonials } from "./content";
import { SOCIAL_LINKS } from "@/lib/seo";
import styles from "./apprenticeship.module.css";

export default function Testimonials() {
  const track = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 2);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const scroll = (direction: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // One card per click: card width + the grid gap.
    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0") : el.clientWidth;
    el.scrollBy({ left: direction * step, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section className={`${styles.section} ${styles.testimonialsBg}`} aria-labelledby="testimonials-title">
      <div className={styles.container}>
        <div className={styles.split}>
          <div><Heading id="testimonials-title" eyebrow="FROM THE PEOPLE WHO DID THE WORK">See What the Experience Was Like From the Inside.</Heading></div>
          <div className={styles.splitAside}>
            <p className={styles.lead}>Hear from people who have experienced the ProductPointers apprenticeship and learn how practical assignments, collaboration, mentorship and feedback shaped their development.</p>
            <p className={styles.lead}>Explore their experiences, the work they completed and what changed in their approach to their chosen discipline.</p>
          </div>
        </div>
        <ul ref={track} className={styles.quoteTrack} onScroll={update} aria-label="Participant testimonials" tabIndex={0}>
          {testimonials.map(item => (
            <li key={item.quote} className={styles.quoteCard}>
              <figure style={{ display: "contents" }}>
                <span className={styles.quoteMark} aria-hidden="true">&ldquo;</span>
                <blockquote>{item.quote}</blockquote>
                <figcaption className={styles.quoteAuthor}>
                  {item.photo
                    ? <Image src={item.photo} alt="" width={34} height={34} className={styles.quoteAvatar} />
                    : <span className={styles.quoteAvatar} aria-hidden="true">{item.name.split(" ").slice(0, 2).map(word => word[0]).join("")}</span>}
                  <span><strong>{item.name}</strong><span>{item.role}</span></span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <div className={styles.quoteControls}>
          <a href={SOCIAL_LINKS.youtube} target="_blank" rel="noopener noreferrer" className={styles.youtubeButton}>View more testimonials on youtube <ArrowRight size={20} aria-hidden="true" /></a>
          <div className={styles.arrows}>
            <button type="button" onClick={() => scroll(-1)} disabled={atStart} aria-label="Previous testimonial"><ArrowLeft size={20} aria-hidden="true" /></button>
            <button type="button" onClick={() => scroll(1)} disabled={atEnd} aria-label="Next testimonial"><ArrowRight size={20} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
