import type { Metadata } from "next";
import TrackSelection from "@/components/apprenticeship/TrackSelection";
import { findIndustry, findTrack } from "@/components/apprenticeship/content";

export const metadata: Metadata = { title: "Choose Your Apprenticeship Track", robots: { index: false, follow: false } };

type Search = Promise<{ track?: string; industry?: string; altIndustry?: string; scholarship?: string }>;

export default async function ApprenticeshipTrackPage({ searchParams }: { searchParams: Search }) {
  const { track, industry, altIndustry, scholarship } = await searchParams;
  return (
    <TrackSelection
      initialTrack={findTrack(track)?.slug}
      initialIndustry={findIndustry(industry)?.slug}
      initialAltIndustry={findIndustry(altIndustry)?.slug}
      scholarship={scholarship || undefined}
    />
  );
}
