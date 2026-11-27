export type UploadOutcome = { ok: true; id: string } | { ok: false; error: string };

const FALLBACK = "The upload did not finish. Try again.";

// Reads the route's JSON answer. Anything unexpected becomes the fallback sentence.
export function parseUploadResponse(status: number, text: string): UploadOutcome {
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  const record = body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {};
  if (status === 200 && record.ok === true && typeof record.id === "string") return { ok: true, id: record.id };
  return { ok: false, error: typeof record.error === "string" ? record.error : FALLBACK };
}
