"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type SelectHTMLAttributes } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Loader2 } from "lucide-react";
import { FaLinkedin } from "react-icons/fa";
import { registerApplication } from "@/lib/application";
import type { ScholarshipListing } from "@/lib/scholarships";
import { industries, type Track } from "../content";
import { DIAL_CODES, EDUCATION_LEVELS, LOCATION_SUGGESTIONS, applicationCopy, applicationResponses, foundationLink, wordCount } from "./form";
import base from "@/components/ppap/application/scholarship.module.css";
import styles from "./application.module.css";

// HTML patterns use Unicode Sets and require these punctuation characters to be escaped.
const phonePattern = String.raw`[0-9 \(\)\-]{7,20}`;
const MAX_WORDS = 200;

type Props = {
  track: Track;
  /** Live PPIP scholarship; null when it could not be loaded. */
  scholarship: ScholarshipListing | null;
  /** Industry slugs chosen on /apprenticeship/track, used as defaults. */
  initialIndustry?: string;
  initialAltIndustry?: string;
};

export default function ApprenticeshipApplication({ scholarship, ...props }: Props) {
  if (!scholarship || !scholarship.isOpen) return <Unavailable closed={!!scholarship} />;
  return <ApplicationForm scholarship={scholarship} {...props} />;
}

function Section({ number, title, description, children, required = false }: { number: number; title: string; description: string; children: ReactNode; required?: boolean }) {
  const id = `apprenticeship-section-${number}`;
  return (
    <section className={base.section} aria-labelledby={id}>
      <div className={base.sectionHeading}>
        <span>{number}</span>
        <div><h2 id={id}>{title}</h2><p>{description}</p></div>
        {required && <p className={base.requiredNote}>* Required</p>}
      </div>
      {children}
    </section>
  );
}

/** Field label with the required marker pushed to the right edge, as in the design. */
function Label({ htmlFor, children, required = false }: { htmlFor: string; children: ReactNode; required?: boolean }) {
  return <label htmlFor={htmlFor} className={`${base.label} ${styles.label}`}>{children}{required && <span aria-hidden="true">*</span>}</label>;
}

function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <div className={styles.selectWrap}><select {...props}>{children}</select><ChevronDown size={18} aria-hidden="true" /></div>;
}

function WordLimitedAnswer({ name, label, hint, placeholder, limit }: { name: string; label: string; hint: ReactNode; placeholder: string; limit?: number }) {
  const [text, setText] = useState("");
  const id = useId();
  const count = wordCount(text);
  return (
    <div>
      <Label htmlFor={name} required>{label}</Label>
      <p id={`${id}-hint`} className={base.hint}>{hint}</p>
      <textarea
        id={name} name={name} value={text} required maxLength={10000} placeholder={placeholder}
        aria-describedby={`${id}-hint ${id}-count`}
        onChange={event => { const value = event.target.value; event.target.setCustomValidity(limit && wordCount(value) > limit ? `Please use ${limit} words or fewer.` : ""); setText(value); }}
      />
      <p id={`${id}-count`} className={base.wordCount}>{limit ? `${count}/${limit} words` : `${count} words`}</p>
    </div>
  );
}

function ApplicationForm({ track, scholarship, initialIndustry = "", initialAltIndustry = "" }: Omit<Props, "scholarship"> & { scholarship: ScholarshipListing }) {
  const copy = applicationCopy(track, scholarship);
  const [industry, setIndustry] = useState(initialIndustry);
  const [altIndustry, setAltIndustry] = useState(initialAltIndustry !== initialIndustry ? initialAltIndustry : "");
  const [journey, setJourney] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<"interview" | "ineligible">();
  const submitLock = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current) return;
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const fail = (message: string, focusId?: string) => { setError(message); if (focusId) document.getElementById(focusId)?.focus(); };

    if (!value("industry")) return fail("Choose your primary industry preference.", "primary-industry");
    if (!value("firstName") || !value("lastName") || !value("location")) return fail("Please complete all required fields with your details.");
    const training = value("trainingCompleted");
    if (training !== "Yes" && training !== "No") return fail(`Answer “${copy.trainingQuestion}”`);
    if (!value("journey") || (value("journey") === "Others" && !value("otherJourney"))) return fail("Tell us where you are today in your journey.");
    if (!value("motivation") || !value("problem")) return fail("Please answer both motivation questions.");
    if (wordCount(value("problem")) > MAX_WORDS) return fail(`Please keep your answer to ${MAX_WORDS} words or fewer.`, "problem");
    const digits = value("phone").replace(/\D/g, "").replace(/^0+/, "");
    const phoneNumber = `${value("dialCode")}${digits}`;
    if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber)) return fail("Please enter a valid WhatsApp phone number, without the country code.", "apprenticeship-phone");

    submitLock.current = true;
    setSending(true);
    setError("");
    try {
      const response = await registerApplication({
        fullname: `${value("firstName")} ${value("lastName")}`,
        email: value("email"),
        phoneNumber,
        programCode: "PPIP",
        scholarshipId: scholarship.id,
        ppipTrainingCompleted: training === "Yes",
        responses: applicationResponses(data, track, scholarship, copy),
      });
      if (!response.applicationId) throw new Error("No application confirmation was returned. Please contact the team before submitting again.");
      if (response.nextStep !== "interview" && response.nextStep !== "ineligible") throw new Error("The application was received, but the next step could not be confirmed. Please contact the team.");
      setResult(response.nextStep);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your application could not be submitted. Please try again.");
    } finally {
      submitLock.current = false;
      setSending(false);
    }
  }

  if (result) return <Received track={track} ineligible={result === "ineligible"} />;

  return (
    <div className={base.page}>
      <div className={base.card}>
        <header className={`${base.header} ${styles.header}`}>
          <h1>Scholarship Application</h1>
          <p>{track.title}</p>
        </header>

        <form className={base.form} onSubmit={submit} aria-busy={sending}>
          <aside className={styles.foundation} aria-labelledby="foundation-title">
            <p className={styles.foundationEyebrow}>Do you need to build your foundation first?</p>
            <h2 id="foundation-title">Build Your Foundation Before Taking on Practical Work.</h2>
            <p>The apprenticeship is designed for people who have already developed foundational knowledge in their chosen discipline.</p>
            <p>If you’re completely new to your selected track, we encourage you to build that foundation before applying.</p>
            <p>Explore the relevant foundational learning opportunities available through ProductPointers and prepare yourself to get the most out of the apprenticeship.</p>
          </aside>

          <fieldset disabled={sending} className={base.fields}>
            <section className={styles.industry} aria-labelledby="industry-title">
              <h2 id="industry-title">Industry preferences</h2>
              <p className={styles.cohort}>{copy.cohort}</p>
              <div className={base.grid}>
                <div>
                  <label htmlFor="primary-industry" className={base.label}>Primary industry preference <span aria-hidden="true">*</span></label>
                  <Select id="primary-industry" name="industry" required value={industry} onChange={event => { const next = event.target.value; setIndustry(next); if (next === altIndustry) setAltIndustry(""); }}>
                    <option value="" disabled>Select an industry</option>
                    {industries.map(item => <option key={item.slug} value={item.slug}>{item.title}</option>)}
                  </Select>
                </div>
                <div>
                  <label htmlFor="alt-industry" className={base.label}>Alternative industry preference (optional)</label>
                  <Select id="alt-industry" name="altIndustry" value={altIndustry} onChange={event => setAltIndustry(event.target.value)}>
                    <option value="">No alternative selected</option>
                    {industries.filter(item => item.slug !== industry).map(item => <option key={item.slug} value={item.slug}>{item.title}</option>)}
                  </Select>
                </div>
              </div>
              <p className={styles.industryNote}>Your industry preference is considered during the application process. However, selecting an industry does not guarantee placement in that industry. Final allocation is based on your application assessment, interview performance, programme requirements and available team placements.</p>
            </section>

            <Section number={1} title="Personal Information" description="Provide your official contact details for candidate tracking." required>
              <div className={base.grid}>
                <div><Label htmlFor="apprenticeship-first-name" required>First Name</Label><input id="apprenticeship-first-name" name="firstName" autoComplete="given-name" placeholder="John" required maxLength={80} /></div>
                <div><Label htmlFor="apprenticeship-last-name" required>Last Name</Label><input id="apprenticeship-last-name" name="lastName" autoComplete="family-name" placeholder="Jack" required maxLength={80} /></div>
                <div><Label htmlFor="apprenticeship-email" required>Email Address</Label><input id="apprenticeship-email" name="email" type="email" autoComplete="email" placeholder="Enter your email address" required maxLength={254} /></div>
                <div>
                  <Label htmlFor="apprenticeship-phone" required>WhatsApp Phone Number</Label>
                  <div className={base.phone}>
                    <Select name="dialCode" aria-label="Phone country code" defaultValue="+234">{DIAL_CODES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</Select>
                    <input id="apprenticeship-phone" name="phone" type="tel" autoComplete="tel-national" placeholder="801 234 5678" required pattern={phonePattern} />
                  </div>
                </div>
                <div className={base.fullWidth}>
                  <Label htmlFor="apprenticeship-location" required>Where are you currently based?</Label>
                  <input id="apprenticeship-location" name="location" autoComplete="address-level2" placeholder="Lagos, Nigeria" list="apprenticeship-locations" required maxLength={150} />
                  <datalist id="apprenticeship-locations">{LOCATION_SUGGESTIONS.map(place => <option key={place} value={place} />)}</datalist>
                </div>
              </div>
            </Section>

            <Section number={2} title="Education & Eligibility Verification" description="Provide your academic status.">
              <Label htmlFor="apprenticeship-education" required>Highest Level of Education</Label>
              <Select id="apprenticeship-education" name="education" required defaultValue="">
                <option value="" disabled>Select highest education completed or ongoing</option>
                {EDUCATION_LEVELS.map(level => <option key={level}>{level}</option>)}
              </Select>
            </Section>

            <Section number={3} title="Your Track Journey & Profile" description="Help us understand your current background and experience level.">
              <fieldset className={base.choices}>
                <legend className={`${base.label} ${styles.label}`}>{copy.trainingQuestion}<span aria-hidden="true">*</span></legend>
                {["Yes", "No"].map(answer => <label key={answer} className={base.choice}><input type="radio" name="trainingCompleted" value={answer} required /><span>{answer}</span></label>)}
              </fieldset>
              <fieldset className={`${base.choices} ${base.extra}`}>
                <legend className={`${base.label} ${styles.label}`}>{copy.journeyQuestion}<span aria-hidden="true">*</span></legend>
                {copy.journeyOptions.map(option => <label key={option} className={base.choice}><input type="radio" name="journey" value={option} checked={journey === option} onChange={() => setJourney(option)} required /><span>{option}</span></label>)}
              </fieldset>
              {journey === "Others" && <div className={base.extra}><Label htmlFor="otherJourney" required>Tell us about your journey</Label><input id="otherJourney" name="otherJourney" required maxLength={300} /></div>}
              <div className={base.extra}>
                <Label htmlFor="apprenticeship-linkedin">LinkedIn Profile</Label>
                <div className={styles.iconInput}><FaLinkedin size={14} aria-hidden="true" /><input id="apprenticeship-linkedin" name="linkedin" type="url" placeholder="https://www.linkedin.com/in/yourprofile" maxLength={500} /></div>
              </div>
            </Section>

            <Section number={4} title="Motivation & Program Commitment" description="Your answers help our selection committee evaluate your readiness and passion.">
              <div className={base.stack}>
                <WordLimitedAnswer name="motivation" label={copy.motivationQuestion} hint={<>Recommended Length: <strong>100 To 150 Words.</strong></>} placeholder="Share your motivation…" />
                <WordLimitedAnswer name="problem" label={copy.problemQuestion} hint={<>Maximum: <strong>{MAX_WORDS} Words.</strong></>} placeholder="e.g. A problem in Finance, Healthcare…" limit={MAX_WORDS} />
                <div className={base.commitment}>
                  <fieldset className={base.choices}>
                    <legend className={base.label}>{copy.commitmentQuestion} <span aria-hidden="true">*</span></legend>
                    <label className={base.choice}><input type="radio" name="commitment" value="Yes" required /><span>{copy.commitmentYes}</span></label>
                    <label className={base.choice}><input type="radio" name="commitment" value="No" required /><span>{copy.commitmentNo}</span></label>
                  </fieldset>
                </div>
              </div>
            </Section>

            <Section number={5} title="Application Declaration" description="Please confirm your application terms before submitting.">
              <fieldset className={base.choices}>
                <legend className={`${base.label} ${styles.label}`}>Please check all boxes to confirm your submission:<span aria-hidden="true">*</span></legend>
                {copy.declarations.map((declaration, index) => <label key={declaration} className={base.choice}><input type="checkbox" name={`declaration-${index}`} required /><span>{declaration}</span></label>)}
              </fieldset>
            </Section>
          </fieldset>

          {error && <p className={base.error} role="alert">{error}</p>}
          <div className={base.submitRow}>
            <button type="submit" disabled={sending} className={base.submit}>
              {sending ? <><Loader2 size={20} className={base.spinner} aria-hidden="true" />Submitting…</> : <>Submit Application<ArrowRight size={20} aria-hidden="true" /></>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Received({ track, ineligible }: { track: Track; ineligible: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const foundation = foundationLink(track);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className={base.page}>
      <section className={base.successCard} aria-labelledby="application-received-title">
        <header className={base.successHeader}>
          <h1 id="application-received-title" ref={heading} tabIndex={-1}>Application received</h1>
        </header>
        <div className={base.successBody}>
          {ineligible ? (
            <>
              <p className={base.received}>Foundational {track.discipline} training is required for this apprenticeship.</p>
              <Link href={foundation.href} className={base.waitlist}>{foundation.label}</Link>
            </>
          ) : (
            <p className={base.received}>Check your email for your private interview link. The interview takes about 15 minutes and the link expires in 7 days.</p>
          )}
        </div>
      </section>
    </div>
  );
}

/** Shown instead of the form when the live scholarship can't be loaded or isn't accepting applications. */
function Unavailable({ closed }: { closed: boolean }) {
  return (
    <div className={base.page}>
      <section className={base.successCard} aria-labelledby="apprenticeship-unavailable-title">
        <header className={base.header}>
          <h1 id="apprenticeship-unavailable-title">{closed ? "Applications Closed" : "Scholarship Unavailable"}</h1>
          <p>{closed ? "The apprenticeship scholarship is not accepting applications right now." : "We couldn’t load the scholarship details. Please refresh the page or try again shortly."}</p>
        </header>
        <div className={base.successBody}><Link href="/scholarships#available-scholarships" className={base.waitlist}>See Available Scholarships</Link></div>
      </section>
    </div>
  );
}
