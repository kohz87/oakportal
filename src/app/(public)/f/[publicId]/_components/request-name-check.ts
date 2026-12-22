import { isNameCheckRecord } from "@/lib/forms/name-check/is-name-check-record";
import { makeUnavailableNameCheck } from "@/lib/forms/name-check/make-unavailable-name-check";
import { parseNameCheckResult } from "@/lib/forms/name-check/parse-name-check-result";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";

// How long the page waits for a check before it says the check could not be made.
export const NAME_CHECK_WAIT_MS = 10_000;

// Asks the check route about one name. Never rejects and never waits for ever: a failed, unreadable or late answer becomes "not
// available now", so it never blocks the form. proof is the server's signed note that this name was checked.
export async function requestNameCheck(url: string, fieldKey: string, name: string): Promise<NameCheckResultValue & { proof?: string }> {
  const checkedAt = new Date().toISOString();
  const unavailable = (reason: string) => makeUnavailableNameCheck(name, checkedAt, reason, "client");
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<NameCheckResultValue>((resolve) => {
    timer = setTimeout(() => {
      abort.abort();
      resolve(unavailable("CHECK_TIMED_OUT"));
    }, NAME_CHECK_WAIT_MS);
  });
  const ask = async (): Promise<NameCheckResultValue & { proof?: string }> => {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fieldKey, name }),
        signal: abort.signal,
      });
      if (response.status === 429) return unavailable("RATE_LIMITED");
      const data: unknown = await response.json();
      if (response.ok && isNameCheckRecord(data)) {
        const parsed = parseNameCheckResult({ ...data, name, checkedAt: typeof data.checkedAt === "string" ? data.checkedAt : checkedAt });
        if (parsed) return { ...parsed, source: "client", ...(typeof data.proof === "string" ? { proof: data.proof } : {}) };
      }
    } catch {
      // Fall through: the visitor sees the same "not available now" message as for any failed check.
    }
    return unavailable("CHECK_UNAVAILABLE");
  };
  try {
    return await Promise.race([ask(), late]);
  } finally {
    clearTimeout(timer);
  }
}
