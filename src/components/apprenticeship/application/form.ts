import type { ApplicationResponseItem } from "@/lib/application";
import type { ScholarshipListing } from "@/lib/scholarships";
import { COHORT_LABEL, findIndustry, type Track } from "../content";

const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

export const wordCount = (value: string) => value.trim().split(/\s+/).filter(Boolean).length;

export const EDUCATION_LEVELS = ["Secondary school", "Undergraduate", "OND / NCE", "HND", "Bachelor’s degree", "Postgraduate diploma", "Master’s degree", "Doctorate", "Other"];
export const LOCATION_SUGGESTIONS = ["Lagos, Nigeria", "Abuja, Nigeria", "Port Harcourt, Nigeria", "Ibadan, Nigeria", "Accra, Ghana", "Nairobi, Kenya"];
export const DIAL_CODES = [["+234", "NG +234"], ["+233", "GH +233"], ["+254", "KE +254"], ["+27", "ZA +27"], ["+44", "UK +44"], ["+1", "US/CA +1"]] as const;

/** Where a "No" to the training question points people. Only PM has a ProductPointers foundation programme. */
export function foundationLink(track: Track) {
  return track.slug === "product-management"
    ? { href: "/accelerator#pricing", label: "Explore the Accelerator Programme" }
    : { href: "/courses", label: "Explore Foundational Courses" };
}

/**
 * Every track-specific and fee-specific line of the form. The fee comes from the live
 * PPIP scholarship (GET /program/PPIP/scholarships), the wording from the chosen track.
 */
export function applicationCopy(track: Track, scholarship: ScholarshipListing) {
  const fee = naira(scholarship.payable);
  return {
    fee,
    cohort: COHORT_LABEL,
    trainingQuestion: `Have you completed foundational ${track.discipline} training?`,
    journeyQuestion: `Which best describes where you are today in your ${track.discipline} journey?`,
    journeyOptions: [`Entry-level / Associate ${track.role}`, track.role, `Career switcher exploring ${track.discipline}`, "Others"],
    motivationQuestion: `Why do you want to join the ${track.title} track of the ProductPointers Apprenticeship Programme?`,
    problemQuestion: "Describe a problem you’ve noticed in the real world that you’d love to solve.",
    commitmentQuestion: `Can you commit to the full 12-week apprenticeship and pay the ${fee} scholarship commitment fee if selected?`,
    commitmentYes: `Yes, I can commit to the full programme schedule and pay the ${fee} scholarship commitment fee.`,
    commitmentNo: "No, I am unable to make this financial or time commitment at this time.",
    declarations: [
      "I confirm that the information and documents provided in this application are accurate, complete, and truthful.",
      "I understand that submitting this application does not automatically guarantee selection for a scholarship slot.",
      `I understand that selected scholars will be required to pay the ${fee} commitment fee to secure their scholarship slot.`,
    ],
  };
}

export type ApplicationCopy = ReturnType<typeof applicationCopy>;

/** Answers sent as `responses` on POST /application/register. Empty answers are dropped. */
export function applicationResponses(data: FormData, track: Track, scholarship: ScholarshipListing, copy: ApplicationCopy): ApplicationResponseItem[] {
  const answer = (name: string) => String(data.get(name) ?? "").trim();
  const industryTitle = (name: string) => findIndustry(answer(name))?.title ?? "";
  const journey = answer("journey") === "Others" ? `Others: ${answer("otherJourney")}` : answer("journey");
  return [
    { category: "TRACK_SELECTION", question: "Application type", response: `${scholarship.name} (${scholarship.code}) — ProductPointers Apprenticeship Programme` },
    { category: "TRACK_SELECTION", question: "Apprenticeship track", response: track.title },
    { category: "TRACK_SELECTION", question: `Primary industry preference (${copy.cohort})`, response: industryTitle("industry") },
    { category: "TRACK_SELECTION", question: "Alternative industry preference", response: industryTitle("altIndustry") },
    { category: "CURRENT_ROLE", question: "Where are you currently based?", response: answer("location") },
    { category: "EXPERIENCE", question: "Highest level of education", response: answer("education") },
    { category: "EXPERIENCE", question: copy.trainingQuestion, response: answer("trainingCompleted") },
    { category: "EXPERIENCE", question: copy.journeyQuestion, response: journey },
    { category: "EXPERIENCE", question: "LinkedIn profile", response: answer("linkedin") },
    { category: "MOTIVATION", question: copy.motivationQuestion, response: answer("motivation") },
    { category: "MOTIVATION", question: copy.problemQuestion, response: answer("problem") },
    { category: "COMMITMENT", question: copy.commitmentQuestion, response: answer("commitment") },
    ...copy.declarations.map((question, index) => ({ category: "COMMITMENT", question, response: data.get(`declaration-${index}`) === "on" ? "Confirmed" : "Not confirmed" })),
  ].filter(item => item.response.length > 0);
}
