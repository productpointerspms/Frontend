import type { Metadata } from "next";
import PpipInterview from "@/components/ppip/interview/PpipInterview";

// Private page opened from the emailed link: keep it out of search and don't leak the link in referrers.
export const metadata: Metadata = {
  title: "PPIP Interview",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PPIPInterviewPage() {
  return <PpipInterview />;
}
