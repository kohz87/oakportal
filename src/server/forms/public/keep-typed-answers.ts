import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { toInputJson } from "@/server/forms/to-input-json";
import { idReasonOfError } from "@/server/forms/id-reason-of-error";
import { WRONG_ID_MASK } from "@/server/forms/repeat/wrong-id-mask";
import { answerClipLimit } from "./answer-clip-limit";
import { clipAnswer } from "./clip-answer";
import { keptChoiceAnswer } from "./kept-choice-answer";
import type { PublicFormField } from "./public-form-view";

// A draft only takes valid answers, so a wrong typed answer (a mistyped email, a date that is not a date) would be lost.
// This writes the typed text of the wrong questions back onto the draft so the page can show it with the right reason.
// Never an ID number (it is not kept as text anywhere) or a file. Choices keep their real picks, Other text and nested picks.
// A wrong ID number leaves a marker instead ({ cleared: true, reason }), so the page can mark the question again on a later
// resume and say why. errors are the refusal messages by key; only the reason's code is kept from them.
export async function keepTypedAnswers(
  ctx: Ctx,
  draftId: string,
  fields: readonly PublicFormField[],
  wrongKeys: readonly string[],
  typed: Record<string, unknown>,
  errors: Readonly<Record<string, readonly string[]>> = {},
): Promise<void> {
  const keep: Record<string, unknown> = {};
  for (const key of wrongKeys) {
    const field = fields.find((candidate) => candidate.key === key);
    const value = typed[key];
    if (field?.isIdNumber) {
      const reason = idReasonOfError(errors[key]?.[0]);
      keep[key] = { masked: WRONG_ID_MASK, cleared: true, ...(reason ? { reason } : {}) };
      continue;
    }
    if (field && (field.type === "DROPDOWN" || field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE")) {
      // A choice that is not one of the options cannot be shown and would count as answered: only the real picks are kept.
      const picked = keptChoiceAnswer(field, value);
      if (picked !== undefined) keep[key] = picked;
      continue;
    }
    if (!field || field.type === "FILE_UPLOAD" || typeof value !== "string") continue;
    // A drawn picture is never cut to the length of a text answer (a cut picture is not a picture): only a typed name is kept.
    if (field.type === "SIGNATURE" && value.startsWith("data:")) continue;
    const text = clipAnswer(value, answerClipLimit(field));
    if (text !== "") keep[key] = text;
  }
  if (Object.keys(keep).length === 0) return;
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({ where: { id: draftId } });
  if (!draft) return;
  await scoped.formDraft.updateMany({ where: { id: draftId }, data: { answers: toInputJson({ ...asJsonRecord(draft.answers), ...keep }) } });
}
