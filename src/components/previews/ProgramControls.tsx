"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./program.module.css";
import interviewStyles from "./interview.module.css";

export function Badge({ tone, children }: { tone: "green" | "muted" | "amber"; children: ReactNode }) {
  return <span className={styles.badge} data-tone={tone}>{children}</span>;
}

export function Field({ label, hint, children }: {
  label: string;
  hint?: string;
  children: (id: string, hintId?: string) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? id + "-hint" : undefined;
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    {children(id, hintId)}
    {hint && <p id={hintId} className={styles.hint}>{hint}</p>}
  </div>;
}

export function Tabs({ labels, selected, onSelect, name }: {
  labels: string[];
  selected: string;
  onSelect: (value: string) => void;
  name: string;
}) {
  return <div className={styles.tabs} role="group" aria-label={name}>
    {labels.map(label => <button type="button" key={label} aria-pressed={label === selected} onClick={() => onSelect(label)}>{label}</button>)}
  </div>;
}

export function ProgramDialog({ title, close, submit, children, save, danger }: {
  title: string;
  close: () => void;
  submit?: () => Promise<void>;
  children: ReactNode;
  save?: string;
  danger?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (opener instanceof HTMLElement && opener.isConnected && document.activeElement === document.body) opener.focus();
    };
  }, []);

  async function confirm() {
    if (!submit || pending) return;
    setPending(true);
    setError("");
    try {
      await submit();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit the interview.");
    } finally {
      setPending(false);
    }
  }

  return <dialog ref={dialog} aria-labelledby={titleId} className={styles.dialog} onCancel={event => {
    event.preventDefault();
    if (!pending) close();
  }}>
    <header className={styles.dialogHeader}>
      <h2 id={titleId}>{title}</h2>
      <button type="button" className={styles.iconButton} aria-label="Close dialog" disabled={pending} onClick={close}>
        <X size={19} aria-hidden />
      </button>
    </header>
    <div className={styles.dialogBody}>
      {children}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
    {submit && <div className={styles.dialogActions}>
      <button type="button" className={styles.secondary} disabled={pending} onClick={close}>Cancel</button>
      <button type="button" className={danger ? interviewStyles.danger : styles.primary} disabled={pending} onClick={() => void confirm()}>
        {pending ? "Submitting…" : save}
      </button>
    </div>}
  </dialog>;
}
