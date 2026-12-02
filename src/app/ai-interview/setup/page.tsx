import { redirect } from "next/navigation";
import { CandidateInterview } from "@/components/previews/CandidateInterview";
import { adminSiteUrl } from "@/lib/admin-site";
import { inter } from "@/lib/fonts";
import styles from "@/components/previews/program.module.css";

export const metadata = { title: "Interview setup", robots: { index: false, follow: false } };

export default async function InterviewSetupPage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  if ((await searchParams).preview === "1") {
    const preview = adminSiteUrl("/admin/ai-interview/preview");
    if (preview) redirect(preview.href);
  }

  return <div className={`${inter.className} ${styles.program}`}><CandidateInterview /></div>;
}
