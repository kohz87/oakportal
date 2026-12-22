import type { Ctx } from "@/lib/ctx/types";
import type { FormPostTarget } from "@/server/forms/public/form-post-target";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { checkPendingNames } from "./check-pending-names";
import { isNameCheckProofValid } from "./is-name-check-proof-valid";
import type { KeptNameChecks } from "./kept-name-checks-keys";
import { nameCheckProofInputName } from "./name-check-proof-input-name";
import { pendingNameChecks, type PendingNameCheck } from "./pending-name-checks";

// The rule for company names on Continue and Submit. A name passes when the draft shows it was seen for this question, or
// when the page sent a valid proof of its check. Any other name is checked here, its result is kept, and it is held (the page
// comes back to show the result; the next press passes). A check that could not run, or found no room to run, never holds.
// Never throws. Returns the question keys to hold, and the checks to keep on the draft.
export async function holdForNameCheck(
  ctx: Ctx,
  input: {
    formId: string;
    target: Pick<FormPostTarget, "publicId" | "ip">;
    fields: readonly PublicFormField[];
    hidden: ReadonlySet<string>;
    answers: Record<string, unknown>;
    onlyKeys: readonly string[] | null;
    form: FormData;
    kept: KeptNameChecks;
  },
): Promise<{ hold: string[]; kept: KeptNameChecks }> {
  const seen: Record<string, string> = { ...input.kept.seen };
  const results = { ...input.kept.results };
  const nowMs = Date.now();
  const pending: PendingNameCheck[] = [];
  for (const item of pendingNameChecks(input)) {
    if (seen[item.key] === item.name) continue;
    const proof = input.form.get(nameCheckProofInputName(item.key));
    if (typeof proof === "string" && isNameCheckProofValid({ proof, formId: input.formId, fieldKey: item.key, name: item.name, nowMs })) {
      seen[item.key] = item.name;
      // A result kept for an earlier name goes, so what the draft shows always matches what it says was seen.
      delete results[item.key];
      continue;
    }
    pending.push(item);
  }
  if (pending.length === 0) return { hold: [], kept: { seen, results } };
  const found = await checkPendingNames(ctx, pending, input.target);
  const hold: string[] = [];
  for (const item of pending) {
    const result = found[item.key];
    if (!result) continue;
    results[item.key] = result;
    seen[item.key] = item.name;
    if (result.assessment !== "UNAVAILABLE") hold.push(item.key);
  }
  return { hold, kept: { seen, results } };
}
