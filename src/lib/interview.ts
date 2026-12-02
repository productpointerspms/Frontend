// Candidate client for the private PPIP scholarship interview.
//   GET  /interview          read the interview (no deadline until it is started)
//   POST /interview/start    start, or resume, the timed interview
//   PUT  /interview/answer   save one typed answer before the deadline
//   POST /interview/submit   submit the saved answers (idempotent)
// Every call is authorised by the bearer credential in the emailed link. There is no account or login.

import { API_BASE_URL } from "./application";

export interface InterviewQuestion {
  id: string;
  group: string;
  prompt: string;
}

export interface InterviewState {
  intro: string;
  /** ISO timestamp; null until the interview is started. */
  deadlineMs: number | null;
  questions: InterviewQuestion[];
  answers: Record<string, string>;
  submitted: boolean;
}

/** `unauthorized`: the link is invalid or expired. `conflict`: the record changed (e.g. the deadline passed). */
export class InterviewApiError extends Error {
  constructor(message: string, readonly kind: "unauthorized" | "conflict" | "invalid" | "unavailable") {
    super(message);
  }
}

const SUCCESS_CODES = new Set(["00", "0", "200", "201"]);
const TOKEN_KEY = "ppip-interview-token";

/**
 * Reads the credential from the emailed link (`#token=…` preferred, `?token=…` accepted), keeps it for
 * this tab only, and removes it from the address bar so it isn't copied, shared or sent as a referrer.
 */
export function takeInterviewToken(): string | null {
  const url = new URL(window.location.href);
  const fromHash = new URLSearchParams(url.hash.replace(/^#/, "")).get("token");
  const fromQuery = url.searchParams.get("token");
  const token = (fromHash || fromQuery || "").trim();
  if (token) {
    try { sessionStorage.setItem(TOKEN_KEY, token); } catch { /* private mode: the token stays only in memory */ }
    url.hash = "";
    url.searchParams.delete("token");
    window.history.replaceState(window.history.state, "", url);
    return token;
  }
  try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function clearInterviewToken() {
  try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* nothing to clear */ }
}

async function call(token: string, path: string, init: { method: string; body?: unknown } = { method: "GET" }): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: init.method,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new InterviewApiError("We couldn't reach the server. Check your connection and try again.", "unavailable");
  }
  const body = await res.json().catch(() => null) as { statusCode?: unknown; message?: unknown; data?: unknown } | null;
  const message = typeof body?.message === "string" && body.message ? body.message : "";
  if (res.status === 401 || res.status === 403) throw new InterviewApiError(message || "This interview link is no longer valid.", "unauthorized");
  if (res.status === 409) throw new InterviewApiError(message || "This interview has changed. Please refresh.", "conflict");
  if (res.status === 400 || res.status === 422) throw new InterviewApiError(message || "That answer couldn't be saved.", "invalid");
  const code = body?.statusCode != null ? String(body.statusCode) : undefined;
  if (!res.ok || (code !== undefined && !SUCCESS_CODES.has(code))) {
    throw new InterviewApiError(message || "Something went wrong. Please try again.", "unavailable");
  }
  return ((body?.data ?? {}) as Record<string, unknown>);
}

function toState(data: Record<string, unknown>): InterviewState {
  const questions = Array.isArray(data.questions)
    ? (data.questions as Record<string, unknown>[])
        .filter((q) => q && typeof q.id === "string" && typeof q.prompt === "string")
        .map((q) => ({ id: String(q.id), group: String(q.group ?? ""), prompt: String(q.prompt) }))
    : [];
  const rawAnswers = data.answers && typeof data.answers === "object" ? (data.answers as Record<string, unknown>) : {};
  const answers: Record<string, string> = {};
  for (const [id, value] of Object.entries(rawAnswers)) if (typeof value === "string") answers[id] = value;
  const deadline = typeof data.deadline === "string" ? Date.parse(data.deadline) : NaN;
  return {
    intro: typeof data.intro === "string" ? data.intro : "",
    deadlineMs: Number.isFinite(deadline) ? deadline : null,
    questions,
    answers,
    submitted: data.submitted != null && data.submitted !== false,
  };
}

export const readInterview = async (token: string) => toState(await call(token, "/interview"));
export const startInterview = async (token: string) => toState(await call(token, "/interview/start", { method: "POST" }));
export const saveInterviewAnswer = async (token: string, id: string, answer: string) => { await call(token, "/interview/answer", { method: "PUT", body: { id, answer } }); };
export const submitInterview = async (token: string) => { await call(token, "/interview/submit", { method: "POST" }); };
