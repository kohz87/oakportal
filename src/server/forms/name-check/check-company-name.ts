import type { Ctx } from "@/lib/ctx/types";
import { makeUnavailableNameCheck } from "@/lib/forms/name-check/make-unavailable-name-check";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import { assessCompanyName } from "./assess-company-name";
import { getRegisterKey } from "./get-register-key";
import { findRegisterCandidates, type RegisterCandidate } from "./find-register-candidates";
import { logCheckFailure } from "./log-check-failure";
import { normalizeCompanyName } from "./normalize-company-name";
import { reasonCodeOfCheckError } from "./reason-code-of-check-error";
import { readRegisterState, type RegisterState } from "./read-register-state";
import { requiresCompanyNameReview } from "./requires-company-name-review";

// Checks a proposed name against this workspace's copy of the public register. Never throws: when the register is empty, unread or
// slow, the result says so and the visitor may continue. The query may take at most timeoutMs (default and ceiling 3 s). Logs no name. The ctx is the form's (no ACRA permission is needed).
export async function checkCompanyName(ctx: Ctx, rawName: string, timeoutMs?: number): Promise<NameCheckResultValue> {
  const name = normalizeCompanyName(rawName);
  const checkedAt = new Date().toISOString();
  let state: RegisterState | null = null;
  let rows: RegisterCandidate[] = [];
  let truncated = false;
  try {
    state = await readRegisterState(ctx);
    if (state && state.entityCount > 0 && !requiresCompanyNameReview(name) && getRegisterKey(name).length > 0) ({ rows, truncated } = await findRegisterCandidates(ctx, name, timeoutMs));
  } catch (err) {
    logCheckFailure(err);
    return makeUnavailableNameCheck(name, checkedAt, reasonCodeOfCheckError(err));
  }
  if (!state || state.entityCount <= 0) return makeUnavailableNameCheck(name, checkedAt, "CHECK_UNAVAILABLE");
  // A name of only ignored words (or with no letters or digits) leaves nothing to compare, so it must never be called free.
  if (!requiresCompanyNameReview(name) && getRegisterKey(name).length === 0) return makeUnavailableNameCheck(name, checkedAt, "NO_COMPARABLE_WORDS");
  const outcome = assessCompanyName(name, rows);
  // A full read that found no match proves nothing: the name may sit in rows that were not read. Never answer AVAILABLE then.
  if (truncated && outcome.assessment === "AVAILABLE") return makeUnavailableNameCheck(name, checkedAt, "TOO_MANY_NAMES");
  return {
    name,
    available: outcome.assessment === "AVAILABLE",
    assessment: outcome.assessment,
    checkedAt,
    dataAsOf: state.dataAsOf,
    records: outcome.records,
    reasonCodes: outcome.reasonCodes,
  };
}
