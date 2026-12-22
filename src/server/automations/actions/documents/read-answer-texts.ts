import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { answerChoicesFor } from "@/server/forms/answer-choices-for";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { responseAnswerText } from "@/server/forms/response-answer-text";
import { withoutIdRowValues } from "@/server/forms/without-id-row-values";

// The answers of one response as text, by question key, worded as the response page words them (choice labels, written dates, rows of a
// list). An ID number question is left out whole, and so is a value in a list row whose name says it is an ID number. Other text is masked
// only for NRIC/FIN and labelled-passport shapes. An answer to a question the form no longer has is read only when it is plain text or a
// number. A question with no answer is absent. Reads only.
export async function readAnswerTexts(ctx: Ctx, submissionId: string): Promise<Record<string, string>> {
  const scoped = getScopedDb(ctx);
  const row = await scoped.formSubmission.findFirst({ where: { id: submissionId, deletedAt: null }, select: { answers: true, formId: true } });
  if (!row) return {};
  const fields = await scoped.formField.findMany({ where: { formId: row.formId } });
  const texts: Record<string, string> = {};
  for (const [key, raw] of Object.entries((row.answers ?? {}) as Record<string, unknown>)) {
    const field = fields.find((candidate) => candidate.key === key);
    if (field && isIdNumberField(field)) continue;
    let text = "";
    if (typeof raw === "number") text = Number.isFinite(raw) ? String(raw) : "";
    else if (field) text = responseAnswerText(withoutIdRowValues(raw), field.type, answerChoicesFor(field, fields));
    else if (typeof raw === "string") text = raw;
    if (text.trim() !== "") texts[key] = maskIdText(text.trim());
  }
  return texts;
}
