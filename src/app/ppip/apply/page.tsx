import type { Metadata } from "next";
import ScholarshipApplication from "@/components/ppap/application/ScholarshipApplication";
import { getScholarshipListing } from "@/lib/scholarships";

export const metadata: Metadata = { title: "PPIP Application", robots: { index: false, follow: false } };

export default async function PPIPApplyPage({ searchParams }: { searchParams: Promise<{ scholarship?: string }> }) {
  const { scholarship } = await searchParams;
  return <ScholarshipApplication program="PPIP" scholarship={await getScholarshipListing("PPIP", scholarship)} />;
}
