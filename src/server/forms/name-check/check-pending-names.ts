import type { Ctx } from "@/lib/ctx/types";
import { makeUnavailableNameCheck } from "@/lib/forms/name-check/make-unavailable-name-check";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import type { FormPostTarget } from "@/server/forms/public/form-post-target";
import { checkNameCheckRate } from "./check-name-check-rate";
import { recheckNameChecks } from "./recheck-name-checks";
import type { PendingNameCheck } from "./pending-name-checks";
import { takeNameCheckSlot } from "./take-name-check-slot";

// Checks the pending names on the server, in one search place. Each name takes one of the caller's name-check allowances, as the
// "Check name" button does. Never throws: a used-up allowance, a busy server or a failed search gives the name a "not checked"
// result, so the person is never stopped by the lookup.
export async function checkPendingNames(
  ctx: Ctx,
  pending: readonly PendingNameCheck[],
  target: Pick<FormPostTarget, "publicId" | "ip">,
): Promise<Record<string, NameCheckResultValue>> {
  const at = new Date().toISOString();
  const unavailable = (items: readonly PendingNameCheck[], reason: string) =>
    Object.fromEntries(items.map((item) => [item.key, makeUnavailableNameCheck(item.name, at, reason, "server")]));
  const allowed: PendingNameCheck[] = [];
  const refused: PendingNameCheck[] = [];
  // Counted before a search place is taken, so no place is held while the database counts.
  for (const item of pending) {
    const fits = await checkNameCheckRate(target.ip, target.publicId).catch(() => false);
    (fits ? allowed : refused).push(item);
  }
  const notAllowed = unavailable(refused, "RATE_LIMITED");
  if (allowed.length === 0) return notAllowed;
  const release = takeNameCheckSlot();
  if (!release) return { ...notAllowed, ...unavailable(allowed, "RATE_LIMITED") };
  try {
    const found = await recheckNameChecks(ctx, Object.fromEntries(allowed.map((item) => [item.key, item.name])), allowed.map((item) => item.key));
    return { ...notAllowed, ...found };
  } catch {
    return { ...notAllowed, ...unavailable(allowed, "CHECK_UNAVAILABLE") };
  } finally {
    release();
  }
}
