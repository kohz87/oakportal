import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { findLiveChangeProblem } from "@/lib/live-doc/find-live-change-problem";
import { listCodeAnswers } from "@/lib/live-doc/list-code-answers";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { maskTypedIds, type TypedIds } from "@/lib/live-doc/mask-typed-ids";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { stampLiveChanges } from "@/lib/live-doc/stamp-live-changes";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { assertLiveIdOwners } from "./assert-live-id-owners";
import { assertNobodyDoubled } from "./assert-nobody-doubled";
import { loadNewPeople } from "./load-new-people";

// What a person made of a live document, as it may be stored: only a change the editor can make, people and ID numbers read from the records and never taken from the
// browser, a typed ID number masked, and who changed which value written here. known: the numbers typed for it before.
export async function checkEditedLive(
  ctx: Ctx,
  input: { before: LiveDocument; checked: LiveDocument; companyId: string | null; known: TypedIds; newId: () => string },
): Promise<{ live: LiveDocument; typedIds: TypedIds }> {
  const { before, checked, companyId, known } = input;
  const problem = findLiveChangeProblem(before, checked, await loadNewPeople(ctx, { before, after: checked, companyId }));
  if (problem) throw new ValidationError(problem);
  // One of an older draft may stay until somebody changes it: finalising asks for that (missing-notice-problem.ts).
  const had = listCodeAnswers(before.state);
  const code = listCodeAnswers(checked.state).find((one) => !had.some((old) => old.key === one.key && old.person?.key === one.person?.key && old.value === one.value));
  if (code) throw new ValidationError(code.label + ": " + code.problem);
  await assertNobodyDoubled(ctx, { before, after: checked, companyId });
  await assertLiveIdOwners(ctx, { before, after: checked, companyId, typedIds: known });
  if (isBlankHtml(renderLiveHtml(checked))) throw new ValidationError("The document cannot be empty.");
  const { live: masked, typedIds } = maskTypedIds(checked, known, input.newId);
  return { live: stampLiveChanges(before, masked, { at: new Date().toISOString(), byId: ctx.userId }), typedIds };
}
