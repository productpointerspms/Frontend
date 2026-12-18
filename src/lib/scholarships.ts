// Scholarships come from the backend, with no static copy layered on top:
//   GET /program/scholarships        — every scholarship (the /scholarships page)
//   GET /program/{code}/scholarships — one program's scholarships (the apply pages)
//
// Both return { statusCode, message, data: Scholarship[] }. Each scholarship embeds
// its `requirements` ({ title, subtitle, items }) and its `program` ({ code, title,
// fee, ... }), so name, program, tuition, requirements and dates are all edited in
// the admin. If the API is down the page shows an error state, never stale numbers.

import { API_BASE_URL } from "./application";
import { PROGRAM_CATALOG } from "./programs";

export interface ApiScholarshipRequirements {
  title: string;
  subtitle: string;
  items: string[];
}

export interface ApiScholarshipProgram {
  id: string;
  code: string;
  title: string;
  /** List price (NGN); 0 when missing. */
  fee: number;
  /** "FIXED" (NGN off) or "PERCENTAGE" (% off); applied by `programTuition`. */
  discountType: string;
  discountAmount: number;
  isActive: boolean;
}

export interface ApiScholarship {
  id: string;
  createdAt: string;
  name: string;
  code: string;
  description: string | null;
  eligibility: string;
  /** Percentage of tuition covered, e.g. 73. */
  tuitionSponsorship: number;
  /** Amount (NGN) the selected scholar pays. */
  scholarshipFee: number;
  slotsAvailable: number;
  /** ISO date string, or "" when missing. */
  applicationDeadline: string;
  isApplicationOpen: boolean;
  isActive: boolean;
  requirements: ApiScholarshipRequirements;
  program: ApiScholarshipProgram | null;
}

/** Programs that run scholarships, in display order. */
export const SCHOLARSHIP_PROGRAM_CODES = ["PPAP", "PPMP", "PPIP", "PPFP"] as const;
export type ScholarshipProgramCode = (typeof SCHOLARSHIP_PROGRAM_CODES)[number];

const isProgramCode = (code: string): code is ScholarshipProgramCode =>
  (SCHOLARSHIP_PROGRAM_CODES as readonly string[]).includes(code);

type Raw = Record<string, unknown>;
const asRecord = (v: unknown): Raw | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : null);
const str = (v: unknown) => (v == null ? "" : String(v).trim());
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

function parseRequirements(v: unknown): ApiScholarshipRequirements {
  const r = asRecord(v);
  const items = Array.isArray(r?.items) ? r.items.map(str).filter(Boolean) : [];
  return { title: str(r?.title), subtitle: str(r?.subtitle), items };
}

function parseProgram(v: unknown): ApiScholarshipProgram | null {
  const p = asRecord(v);
  if (!p) return null;
  return {
    id: str(p.id),
    code: str(p.code).toUpperCase(),
    title: str(p.title),
    fee: num(p.fee),
    discountType: str(p.discountType).toUpperCase(),
    discountAmount: num(p.discountAmount),
    isActive: p.isActive === undefined ? true : Boolean(p.isActive),
  };
}

function parseScholarship(s: Raw): ApiScholarship {
  return {
    id: str(s.id),
    createdAt: str(s.createdAt),
    name: str(s.name),
    code: str(s.code).toUpperCase(),
    description: s.description != null ? String(s.description) : null,
    eligibility: str(s.eligibility),
    tuitionSponsorship: num(s.tuitionSponsorship),
    scholarshipFee: num(s.scholarshipFee),
    slotsAvailable: num(s.slotsAvailable),
    applicationDeadline: str(s.applicationDeadline),
    isApplicationOpen: Boolean(s.isApplicationOpen),
    isActive: s.isActive === undefined ? true : Boolean(s.isActive),
    requirements: parseRequirements(s.requirements),
    program: parseProgram(s.program),
  };
}

async function fetchScholarships(path: string): Promise<ApiScholarship[]> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    // Fetched fresh on every request so admin edits show immediately.
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  // Dev-only: this runs on the server, so it prints in the `npm run dev` terminal, not the browser console.
  if (process.env.NODE_ENV !== "production") {
    console.log(`[scholarships] GET ${API_BASE_URL}${path} -> ${res.status}`);
    console.dir(data, { depth: null });
  }
  if (!res.ok) throw new Error(`Could not load scholarships (${res.status})`);
  if (!Array.isArray(data?.data)) throw new Error("Unexpected scholarships response");
  return (data.data as unknown[]).map((s) => parseScholarship(asRecord(s) ?? {}));
}

/** GET /program/scholarships — every scholarship. */
export function getScholarships(): Promise<ApiScholarship[]> {
  return fetchScholarships("/program/scholarships");
}

/** GET /program/{code}/scholarships — scholarships attached to one program. */
export function getProgramScholarships(programCode: string): Promise<ApiScholarship[]> {
  return fetchScholarships(`/program/${encodeURIComponent(programCode)}/scholarships`);
}

/** A scholarship shaped for display. Every value comes from the API. */
export interface ScholarshipListing {
  id: string;
  code: string;
  /** Display-cased, e.g. "Onome Scholarship". */
  name: string;
  /** "" when the API has none. */
  description: string;
  /** Null when the backend links it to no program the site runs (no apply link). */
  programCode: ScholarshipProgramCode | null;
  /** Program title from the API, without the trailing "(CODE)". */
  programName: string;
  eligibility: string;
  sponsorship: number;
  /** Regular tuition; 0 when unknown (the regular-tuition row is hidden). */
  tuition: number;
  payable: number;
  slots: number;
  /** ISO date, or "" when unknown. */
  deadlineISO: string;
  isOpen: boolean;
  /** "" when the scholarship has no program to apply through. */
  applyHref: string;
  requirementsTitle: string;
  requirementsSubtitle: string;
  requirements: string[];
}

/** What a non-scholar pays: program.fee minus program.discountAmount. */
function programTuition(program: ApiScholarshipProgram | null): number {
  if (!program || program.fee <= 0) return 0;
  const { fee, discountType, discountAmount } = program;
  if (discountAmount <= 0) return fee;
  const off = discountType.startsWith("PERCENT") ? (fee * discountAmount) / 100 : discountType === "FIXED" ? discountAmount : 0;
  return Math.max(0, Math.round(fee - off));
}

/** "ONOME SCHOLARSHIP" / "CHISOM Scholarship" -> "Onome Scholarship"; program codes stay upper case ("PPMP Scholarship"). */
export const displayScholarshipName = (name: string) =>
  name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bPp[a-z]p\b/g, (m) => m.toUpperCase());

/** "Fintech Product Management Program (PPFP)" -> "Fintech Product Management Program". */
const stripCodeSuffix = (title: string, code: string) =>
  code ? title.replace(new RegExp(`\\s*\\(${code}\\)\\s*$`, "i"), "") : title;

function toListing(api: ApiScholarship): ScholarshipListing {
  const programCode = api.program && isProgramCode(api.program.code) ? api.program.code : null;
  const landingPath = programCode ? PROGRAM_CATALOG[programCode]?.landingPath : undefined;
  const fee = programTuition(api.program);
  return {
    id: api.id,
    code: api.code,
    name: displayScholarshipName(api.name),
    description: api.description?.trim() ?? "",
    programCode,
    programName: api.program ? stripCodeSuffix(api.program.title, api.program.code) : "",
    eligibility: api.eligibility,
    sponsorship: api.tuitionSponsorship,
    // Only worth showing as "regular tuition" when it is more than the scholar pays.
    tuition: fee > api.scholarshipFee ? fee : 0,
    payable: api.scholarshipFee,
    slots: api.slotsAvailable,
    deadlineISO: api.applicationDeadline,
    isOpen: api.isApplicationOpen,
    applyHref: landingPath
      ? `${landingPath}/apply?plan=scholarship&scholarship=${encodeURIComponent(api.code)}`
      : "",
    requirementsTitle: api.requirements.title,
    requirementsSubtitle: api.requirements.subtitle,
    requirements: api.requirements.items,
  };
}

const isListed = (s: ApiScholarship) => s.isActive && s.program?.isActive !== false;
const createdTime = (s: ApiScholarship) => Date.parse(s.createdAt) || 0;

/** Program display order, then oldest first within a program. */
function compareScholarships(a: ApiScholarship, b: ApiScholarship): number {
  const rank = (s: ApiScholarship) => {
    const i = (SCHOLARSHIP_PROGRAM_CODES as readonly string[]).indexOf(s.program?.code ?? "");
    return i === -1 ? SCHOLARSHIP_PROGRAM_CODES.length : i;
  };
  return rank(a) - rank(b) || createdTime(a) - createdTime(b);
}

/**
 * Active scholarships for /scholarships, from GET /program/scholarships.
 * Throws when the backend is unreachable; callers render an error state.
 */
export async function getScholarshipListings(): Promise<ScholarshipListing[]> {
  return (await getScholarships()).filter(isListed).sort(compareScholarships).map(toListing);
}

/**
 * One scholarship for an apply page, from GET /program/{code}/scholarships.
 * Without a code, picks the program's first open scholarship (oldest first).
 * Null if none matches or the API fails.
 */
export async function getScholarshipListing(
  programCode: ScholarshipProgramCode,
  scholarshipCode?: string | null
): Promise<ScholarshipListing | null> {
  try {
    const active = (await getProgramScholarships(programCode)).filter(isListed).sort(compareScholarships);
    const wanted = scholarshipCode?.trim().toUpperCase();
    const match = wanted
      ? active.find((s) => s.code === wanted)
      : active.find((s) => s.isApplicationOpen) ?? active[0];
    return match ? toListing(match) : null;
  } catch {
    return null;
  }
}

/** e.g. "September 18th, 2026". */
export function formatDeadline(iso: string): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "To be announced";
  const day = d.getUTCDate();
  const v = day % 100;
  const suffix = ["th", "st", "nd", "rd"][(v - 20) % 10] ?? ["th", "st", "nd", "rd"][v] ?? "th";
  const month = d.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  return `${month} ${day}${suffix}, ${d.getUTCFullYear()}`;
}
