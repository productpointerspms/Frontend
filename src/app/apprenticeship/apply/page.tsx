import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PaidApplication from "@/components/preregistration/PPIPPaidApplication";
import ApprenticeshipApplication from "@/components/apprenticeship/application/ApprenticeshipApplication";
import { APPLY_HREF, findIndustry, findTrack } from "@/components/apprenticeship/content";
import { getScholarshipListing } from "@/lib/scholarships";

export const metadata: Metadata = { title: "Apprenticeship Scholarship Application", robots: { index: false, follow: false } };

type Search = Promise<{ plan?: string; scholarship?: string; track?: string; industry?: string; altIndustry?: string }>;

export default async function ApprenticeshipApplyPage({ searchParams }: { searchParams: Search }) {
  const { plan, scholarship, track, industry, altIndustry } = await searchParams;
  if (plan !== "scholarship") return <PaidApplication />;

  // The form is worded for one track, chosen on /apprenticeship/track.
  const chosenTrack = findTrack(track);
  if (!chosenTrack) redirect(scholarship ? `${APPLY_HREF}?scholarship=${encodeURIComponent(scholarship)}` : APPLY_HREF);

  return (
    <ApprenticeshipApplication
      track={chosenTrack}
      scholarship={await getScholarshipListing("PPIP", scholarship)}
      initialIndustry={findIndustry(industry)?.slug}
      initialAltIndustry={findIndustry(altIndustry)?.slug}
    />
  );
}
