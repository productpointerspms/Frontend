import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { getScholarshipListing } from "@/lib/scholarships";
import Hero from "@/components/apprenticeship/Hero";
import Tracks from "@/components/apprenticeship/Tracks";
import Industries from "@/components/apprenticeship/Industries";
import SoundFamiliar from "@/components/apprenticeship/SoundFamiliar";
import DoingTheWork from "@/components/apprenticeship/DoingTheWork";
import SkillsByDoing from "@/components/apprenticeship/SkillsByDoing";
import Journey from "@/components/apprenticeship/Journey";
import CaseStudies from "@/components/apprenticeship/CaseStudies";
import Evidence from "@/components/apprenticeship/Evidence";
import Mentors from "@/components/apprenticeship/Mentors";
import Visibility from "@/components/apprenticeship/Visibility";
import ForYou from "@/components/apprenticeship/ForYou";
import FoundationCallout from "@/components/apprenticeship/FoundationCallout";
import Testimonials from "@/components/apprenticeship/Testimonials";
import ProgrammeDetails from "@/components/apprenticeship/ProgrammeDetails";
import Scholarship from "@/components/apprenticeship/Scholarship";
import FAQ from "@/components/apprenticeship/FAQ";
import FinalCTA from "@/components/apprenticeship/FinalCTA";
import StickyApplyBar from "@/components/StickyApplyBar";
import { APPLY_HREF } from "@/components/apprenticeship/content";
import styles from "@/components/apprenticeship/apprenticeship.module.css";

export const metadata: Metadata = buildMetadata({
  title: "ProductPointers Apprenticeship Programme",
  description:
    "A 12-week, 100% online apprenticeship across 8 tracks. Work on practical projects in a cross-functional product team, get mentorship and leave with evidence of what you can do.",
  path: "/apprenticeship",
});

export default async function ApprenticeshipPage() {
  // Live scholarship commitment fee (GET /program/PPIP/scholarships); null hides the amount.
  const scholarship = await getScholarshipListing("PPIP");

  return (
    <div className={styles.page}>
      <Hero />
      <Tracks />
      <Industries />
      <SoundFamiliar />
      <DoingTheWork />
      <SkillsByDoing />
      <Journey />
      <CaseStudies />
      <Evidence />
      <Mentors />
      <Visibility />
      <ForYou />
      <FoundationCallout />
      <Testimonials />
      <ProgrammeDetails />
      <Scholarship fee={scholarship?.payable ?? null} />
      <FAQ />
      <FinalCTA />
      <StickyApplyBar href={APPLY_HREF} label="Apply for the Apprenticeship" hideOver={["#pricing", "#apprenticeship-final-cta", "footer"]} />
    </div>
  );
}
