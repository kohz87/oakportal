import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { LiveField } from "@/lib/live-doc/live-state-schema";
import { PERSON_ORIGINS, type CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { fieldKeySchema } from "@/lib/templates/sections/oak-node-schemas";
import { checkCompanyAnswers } from "../sources/check-company-answers";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";

// A person or fee picked for the question key.
export const pickedAnswerShape = {
  key: fieldKeySchema,
  answer: z.union([z.strictObject({ person: z.string().max(100), origin: z.enum(PERSON_ORIGINS).optional() }), z.strictObject({ fee: z.string().max(64) })]),
};
export type PickedValue = Pick<LiveField, "value" | "source" | "sourceNote" | "idKey">;

// The values one picked person or fee gives a document of this company, by field: the name and their other details, or the amount. ID numbers are
// masked. A person who has left the company's list since the page was opened is refused by name.
export async function pickedAnswer(
  ctx: Ctx,
  input: { companyId: string; questions: readonly CompanyQuestion[]; key: string; answer: { person: string; origin?: (typeof PERSON_ORIGINS)[number] } | { fee: string } },
): Promise<Record<string, PickedValue>> {
  const { companyId, key, answer } = input;
  const questions = input.questions.filter((question) => question.key === key);
  if (questions.length === 0) throw new ValidationError("This document does not ask that question. Reload the page.");
  const checked = await checkCompanyAnswers(ctx, { answers: { [companyId]: { [key]: answer } }, companyIds: [companyId], questions, place: "In the document" });
  const kept = checked[companyId] ?? {};
  const { values, idKeys } = await resolveCompanyAnswers(ctx, { companyId, answers: kept, questions, since: new Date(), place: "In the document" });
  // Where the person was found, not how they are recorded: a listed director may be a contact too.
  const found = kept[key];
  const other = found && "person" in found && found.origin === "other";
  const base = "fee" in answer ? { source: "service" as const, sourceNote: null } : other ? { source: "contact" as const, sourceNote: values[key] ?? null } : { source: "company" as const, sourceNote: null };
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, { value, ...base, idKey: Object.hasOwn(idKeys, name) && isMaskedId(value) ? idKeys[name]! : null }]),
  );
}
