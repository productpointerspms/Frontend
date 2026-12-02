import { API_BASE_URL } from "./application";

export async function requestInterview<T>(
  token: string,
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(API_BASE_URL + "/interview" + path, {
    method,
    signal,
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + token,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok || result.statusCode !== "00")
    throw Error(result.message || "Interview request failed");
  return result.data;
}

export function candidateProgressPath(token: string) {
  return "/ai-interview/progress#" + encodeURIComponent(token);
}
