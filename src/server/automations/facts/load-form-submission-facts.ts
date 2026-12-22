import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toAnswerFields } from "@/server/forms/to-answer-fields";
import { factValue } from "./fact-value";

export interface SubmissionFacts {
  formId: string;
  // Keys are "answer.<question key>". Values are as stored, with ID numbers reduced to their masks and image data to "Provided".
  facts: Record<string, unknown>;
  // The question's label under the same key, for the plain words of a skip reason.
  labels: Record<string, string>;
}

// The facts of one response for matching and for the run record. Null when the response is gone (the event is then skipped).
export async function loadFormSubmissionFacts(ctx: Ctx, submissionId: string): Promise<SubmissionFacts | null> {
  const scoped = getScopedDb(ctx);
  const row = await scoped.formSubmission.findFirst({ where: { id: submissionId, deletedAt: null }, select: { formId: true, answers: true } });
  if (!row) return null;
  const answers = row.answers && typeof row.answers === "object" && !Array.isArray(row.answers) ? (row.answers as Record<string, unknown>) : {};
  const fields = toAnswerFields(await scoped.formField.findMany({ where: { formId: row.formId } }));
  const idKeys = new Set(fields.filter((field) => field.isIdNumber).map((field) => field.key));
  const facts: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(answers)) facts["answer." + key] = factValue(value, idKeys.has(key));
  const labels = Object.fromEntries(fields.map((field) => ["answer." + field.key, field.label ?? field.key]));
  return { formId: row.formId, facts, labels };
}
