"use client";

import { useState, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import { Field } from "./ProgramControls";
import styles from "./program.module.css";

export function ReferralJoin() {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const [pending,setPending] = useState(false);
  const [code,setCode] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("name") ?? "").trim();
    if (!fullName) { setError("Enter your full name."); return; }
    if (form.get("password") !== form.get("confirmation")) { setError("The passwords must match."); return; }
    if(pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/referrals/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName,
          email: String(form.get("email") ?? "").trim(),
          password: form.get("password"),
          terms: form.has("terms"),
        }),
      });
      const result = await response.json();
      if (!response.ok || result.statusCode !== "00") throw new Error(result.message || "Sign-up failed.");
      setCode(result.data.code);
      setName(fullName);
    } catch (cause) {setError(cause instanceof Error ? cause.message : "Sign-up failed.");}
    finally {setPending(false);}
  }

  return <main className={styles.accountPage}>
    <section className={styles.accountCard} aria-labelledby="referral-join-title">
      <header className={styles.accountHeading}>
        {name && <CircleCheck size={36} aria-hidden />}
        <h1 id="referral-join-title">{name ? "Referral account created" : "Join our referral program"}</h1>
        <p>{name ? `Thanks, ${name}. Your referral code is ${code}. Share it with programme applicants.` : "Create an account and start earning by referring people to ProductPointers."}</p>
      </header>
      {name ? <button type="button" className={styles.secondary} onClick={() => { setName(""); setError(""); }}>Start over</button>
        : <form className={styles.accountForm} method="post" onSubmit={submit}>

          <Field label="Full name">{id => <input id={id} name="name" className={styles.control} required />}</Field>
          <Field label="Email address">{id => <input id={id} name="email" type="email" className={styles.control} required />}</Field>
          <Field label="Create password" hint="Use at least 8 characters.">{(id, hintId) => <input id={id} name="password" type="password" autoComplete="new-password"
            className={styles.control} aria-describedby={hintId} minLength={8} maxLength={72} required />}</Field>
          <Field label="Confirm password">{(id) => <input id={id} name="confirmation" type="password" autoComplete="new-password"
            className={styles.control} minLength={8} maxLength={72} required />}</Field>
          <label className={styles.option}><input type="checkbox" name="terms" required />I agree to the Terms of Service and Privacy Policy.</label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" disabled={pending} className={`${styles.primary} ${styles.accountButton}`}>Create referral account</button>
        </form>}
    </section>
  </main>;
}
