import type { Ctx } from "@/lib/ctx/types";
import { makeUnavailableNameCheck } from "@/lib/forms/name-check/make-unavailable-name-check";
import { NAME_CHECK_NAME_MAX_LENGTH, NAME_CHECK_NAME_MIN_LENGTH, type NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import { checkCompanyName } from "./check-company-name";
import { RECHECK_TOTAL_TIMEOUT_MS } from "./name-check-rules";
import { normalizeCompanyName } from "./normalize-company-name";

// The check made on submit, for every name question the visitor answered. The browser's own results are never trusted: each
// name is checked again here, outside any transaction. A name outside the allowed length is not checked and says so. Never throws.
// The caller passes only the questions that are showing, so a hidden question is not checked. All the names share one time limit
// (RECHECK_TOTAL_TIMEOUT_MS): a name reached after it is spent is not searched and says the check timed out.
export async function recheckNameChecks(
  ctx: Ctx,
  answers: Readonly<Record<string, unknown>>,
  fieldKeys: readonly string[],
): Promise<Record<string, NameCheckResultValue>> {
  const results: Record<string, NameCheckResultValue> = {};
  const deadline = Date.now() + RECHECK_TOTAL_TIMEOUT_MS;
  for (const key of new Set(fieldKeys)) {
    const raw = answers[key];
    const name = typeof raw === "string" ? normalizeCompanyName(raw) : "";
    if (!name) continue;
    if (name.length < NAME_CHECK_NAME_MIN_LENGTH || name.length > NAME_CHECK_NAME_MAX_LENGTH) {
      results[key] = makeUnavailableNameCheck(name, new Date().toISOString(), "NOT_CHECKED", "server");
      continue;
    }
    const remaining = deadline - Date.now();
    results[key] = remaining < 1
      ? makeUnavailableNameCheck(name, new Date().toISOString(), "CHECK_TIMED_OUT", "server")
      : { ...(await checkCompanyName(ctx, name, remaining)), source: "server" };
  }
  return results;
}
