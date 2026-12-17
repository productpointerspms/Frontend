"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { ArrowRight, ChevronDown } from "lucide-react";
import { COHORT_LABEL, industries, tracks } from "./content";
import styles from "./trackSelection.module.css";

type Props = {
  /** Pre-selected track, e.g. from a track card's "Apply Now". */
  initialTrack?: string;
  initialIndustry?: string;
  initialAltIndustry?: string;
  /** Scholarship code to carry through to the application form. */
  scholarship?: string;
};

/**
 * Step before the PPIP scholarship form. A plain GET form to /apprenticeship/apply, so the
 * choices land in the URL and the apply page can validate them on the server.
 */
export default function TrackSelection({ initialTrack = "", initialIndustry = "", initialAltIndustry = "", scholarship }: Props) {
  const [track, setTrack] = useState(initialTrack);
  const [industry, setIndustry] = useState(initialIndustry);
  const [altIndustry, setAltIndustry] = useState(initialAltIndustry !== initialIndustry ? initialAltIndustry : "");
  const [error, setError] = useState("");
  const selected = tracks.find(item => item.slug === track);

  function submit(event: FormEvent<HTMLFormElement>) {
    const missing = !track ? "Choose a track to continue." : !industry ? "Choose your primary industry preference to continue." : "";
    if (!missing) return; // let the browser submit the GET form
    event.preventDefault();
    setError(missing);
    document.getElementById(!track ? "track-heading" : "primary-industry")?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (track) document.getElementById("primary-industry")?.focus();
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>ProductPointers Apprenticeship Programme</p>
          <h1>Choose Your Apprenticeship Track</h1>
          <p className={styles.sub}>Choose the area where you want to develop practical experience.</p>
        </header>

        <form className={styles.body} action="/apprenticeship/apply" method="get" onSubmit={submit} noValidate>
          <input type="hidden" name="plan" value="scholarship" />
          {scholarship && <input type="hidden" name="scholarship" value={scholarship} />}

          <fieldset className={styles.fieldset} aria-describedby="selected-track">
            <legend id="track-heading" className={styles.stepTitle}>01 / Choose one track</legend>
            <div id="selected-track" className={styles.selected} aria-live="polite">
              <span>Selected track</span>
              <strong>{selected?.title ?? "Choose a track"}</strong>
            </div>
            <div className={styles.trackGrid}>
              {tracks.map(item => (
                <label key={item.slug} className={`${styles.track} ${track === item.slug ? styles.trackActive : ""}`}>
                  <span className={styles.trackImage}><Image src={item.thumbnail} alt="" fill sizes="104px" /></span>
                  <span className={styles.trackText}>
                    <span className={styles.trackTitle}>{item.title}</span>
                    <span className={styles.trackDescription}>{item.description}</span>
                  </span>
                  <input type="radio" name="track" value={item.slug} checked={track === item.slug} onChange={() => { setTrack(item.slug); setError(""); }} className={styles.radio} />
                </label>
              ))}
            </div>
          </fieldset>

          <hr className={styles.rule} />

          <section aria-labelledby="industry-heading">
            <p className={styles.stepLabel}>02 / Industry preference</p>
            <h2 id="industry-heading" className={styles.h2}>Choose Your Industry Preference</h2>
            <p className={styles.lead}>Tell us which industry you&apos;d prefer to work in during the apprenticeship.</p>
            <p className={styles.cohort}>{COHORT_LABEL}</p>
            <div className={styles.selects}>
              <div>
                <label htmlFor="primary-industry" className={styles.label}>Primary industry preference <span aria-hidden="true">*</span></label>
                <div className={styles.selectWrap}>
                  <select id="primary-industry" name="industry" value={industry} required aria-required="true" onChange={event => { const value = event.target.value; setIndustry(value); if (value === altIndustry) setAltIndustry(""); setError(""); }}>
                    <option value="" disabled>Select an industry</option>
                    {industries.map(item => <option key={item.slug} value={item.slug}>{item.title}</option>)}
                  </select>
                  <ChevronDown size={18} aria-hidden="true" />
                </div>
              </div>
              <div>
                <label htmlFor="alt-industry" className={styles.label}>Alternative industry preference (optional)</label>
                <div className={styles.selectWrap}>
                  <select id="alt-industry" name="altIndustry" value={altIndustry} onChange={event => setAltIndustry(event.target.value)}>
                    <option value="">No alternative selected</option>
                    {industries.filter(item => item.slug !== industry).map(item => <option key={item.slug} value={item.slug}>{item.title}</option>)}
                  </select>
                  <ChevronDown size={18} aria-hidden="true" />
                </div>
              </div>
            </div>
            <p className={styles.note}>Industry preference does not guarantee placement. Final allocation depends on application assessment, interview performance, programme requirements and available team placements.</p>
          </section>

          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className={styles.submit}>Continue to Application <ArrowRight size={16} aria-hidden="true" /></button>
        </form>
      </div>
    </main>
  );
}
