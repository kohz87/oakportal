import { isNameCheckCurrent } from "@/lib/forms/name-check/is-name-check-current";
import { parseNameCheckResult } from "@/lib/forms/name-check/parse-name-check-result";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import { normalizeCompanyName } from "@/server/forms/name-check/normalize-company-name";

export interface RememberedNameCheck {
  name: string;
  proof: string;
  result: NameCheckResultValue;
}

// The check this browser tab remembers for a question, when it is of the name now in the box. A page that comes back after a file
// upload, a save or an added entry then still knows the name was checked. Anything damaged reads as nothing. When the server drew
// the page with its own result for this name (shown), that one stands: an older "not available" here must never cover it.
export function restoreNameCheck(stored: string | null, typed: string, shown: NameCheckResultValue | null = null): RememberedNameCheck | null {
  if (shown && isNameCheckCurrent(shown, typed)) return null;
  try {
    const value = JSON.parse(stored ?? "null") as { name?: unknown; proof?: unknown; result?: unknown } | null;
    const result = value ? parseNameCheckResult(value.result) : null;
    if (!value || !result || typeof value.name !== "string" || value.name !== normalizeCompanyName(typed)) return null;
    return { name: value.name, proof: typeof value.proof === "string" ? value.proof : "", result };
  } catch {
    return null;
  }
}
