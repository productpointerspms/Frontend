import type { Metadata } from "next";
import { CandidateProgress } from "@/components/previews/CandidateProgress";
import { inter } from "@/lib/fonts";
import styles from "@/components/previews/program.module.css";

export const metadata: Metadata = {
  title: "Application progress",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ApplicationProgressPage() {
  return <div className={`${inter.className} ${styles.program}`}><CandidateProgress /></div>;
}
