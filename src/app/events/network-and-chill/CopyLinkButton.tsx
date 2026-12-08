"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import styles from "./event.module.css";

export default function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the Directions button still works */ }
  }

  return (
    <button type="button" className={styles.copyButton} onClick={copy}>
      {copied ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
      {copied ? "COPIED" : "COPY LINK"}
      <span className="sr-only" role="status">{copied ? "Map link copied" : ""}</span>
    </button>
  );
}
