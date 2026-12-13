import type { SendResult } from "./create-save-queue";

// Posts one draft save to the link's save route. Logs nothing: the body holds the signer's answers.
export async function sendDraft(token: string, body: URLSearchParams): Promise<SendResult> {
  try {
    const response = await fetch("/s/" + encodeURIComponent(token) + "/save", {
      method: "POST",
      body,
      credentials: "same-origin",
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 200) return { kind: "saved" };
    // A link that no longer resolves (voided, or replaced) is a reload too: the page then says so.
    if (response.status === 401 || response.status === 404) return { kind: "reload" };
    if (response.status === 409) {
      const data = (await response.json().catch(() => null)) as { reason?: string; revision?: number } | null;
      if (data?.reason === "stale" && typeof data.revision === "number") return { kind: "stale", revision: data.revision };
      return { kind: "reload" };
    }
    return { kind: "failed" };
  } catch {
    return { kind: "failed" };
  }
}
