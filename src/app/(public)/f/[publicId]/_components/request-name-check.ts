import { isNameCheckRecord } from "@/lib/forms/name-check/is-name-check-record";
import { makeUnavailableNameCheck } from "@/lib/forms/name-check/make-unavailable-name-check";
import { parseNameCheckResult } from "@/lib/forms/name-check/parse-name-check-result";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";

// Asks the check route about one name. Never rejects: a failed or unreadable answer becomes "not available now", so it never
// blocks the form.
export async function requestNameCheck(url: string, fieldKey: string, name: string): Promise<NameCheckResultValue> {
  const checkedAt = new Date().toISOString();
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fieldKey, name }),
    });
    if (response.status === 429) return makeUnavailableNameCheck(name, checkedAt, "RATE_LIMITED", "client");
    const data: unknown = await response.json();
    if (response.ok && isNameCheckRecord(data)) {
      const parsed = parseNameCheckResult({ ...data, name, checkedAt: typeof data.checkedAt === "string" ? data.checkedAt : checkedAt });
      if (parsed) return { ...parsed, source: "client" };
    }
  } catch {
    // Fall through: the visitor sees the same "not available now" message as for any failed check.
  }
  return makeUnavailableNameCheck(name, checkedAt, "CHECK_UNAVAILABLE", "client");
}
