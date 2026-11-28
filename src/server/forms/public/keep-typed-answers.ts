import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { asJsonRecord } from "@/server/forms/as-json-record";
import { toInputJson } from "@/server/forms/to-input-json";
import { clipAnswer } from "./clip-answer";
import type { PublicFormField } from "./public-form-view";

// A draft only takes valid answers, so a wrong typed answer (a mistyped email, a date that is not a date) would be lost.
// This writes the typed text of the wrong questions back onto the draft so the page can show it with the right reason.
// Never an ID number (it is not kept as text anywhere), a file, or a list: only plain text of a question the person typed.
// A wrong ID number leaves a marker instead ({ cleared: true }), so the page can mark the question again on a later resume.
export async function keepTypedAnswers(
  ctx: Ctx,
  draftId: string,
  fields: readonly PublicFormField[],
  wrongKeys: readonly string[],
  typed: Record<string, unknown>,
): Promise<void> {
  const keep: Record<string, unknown> = {};
  for (const key of wrongKeys) {
    const field = fields.find((candidate) => candidate.key === key);
    const value = typed[key];
    if (field?.isIdNumber) {
      keep[key] = { masked: "Not valid, asked again", cleared: true };
      continue;
    }
    if (!field || field.type === "FILE_UPLOAD" || typeof value !== "string") continue;
    // A choice that is not one of the options cannot be shown and would count as answered: leave it off.
    if ((field.type === "DROPDOWN" || field.type === "SINGLE_CHOICE") && !field.options.some((option) => option.value === value)) continue;
    const text = clipAnswer(value);
    if (text !== "") keep[key] = text;
  }
  if (Object.keys(keep).length === 0) return;
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({ where: { id: draftId } });
  if (!draft) return;
  await scoped.formDraft.updateMany({ where: { id: draftId }, data: { answers: toInputJson({ ...asJsonRecord(draft.answers), ...keep }) } });
}
