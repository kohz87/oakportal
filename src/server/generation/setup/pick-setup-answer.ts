import type { Ctx } from "@/lib/ctx/types";
import { HIDDEN_CONTACT_VALUE } from "@/lib/live-doc/hidden-contact-value";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { pickedAnswer, pickedAnswerShape, type PickedValue } from "../live/picked-answer";
import { batchQuestions } from "../sources/batch-questions";
import { loadSetupTemplates, setupRefSchema } from "./load-setup-templates";

const inputSchema = setupRefSchema.extend(pickedAnswerShape);

// The values one picked person or fee gives the documents of a batch that is not made yet (pickedAnswer). What a contact holds stays hidden from
// somebody who may not read contacts, as in the rest of the page.
export async function pickSetupAnswer(ctx: Ctx, input: unknown): Promise<Record<string, PickedValue>> {
  const { key, answer, ...ref } = parseOrThrow(inputSchema, input);
  const { templates } = await loadSetupTemplates(ctx, ref);
  const { questions } = batchQuestions(templates);
  const values = await pickedAnswer(ctx, { companyId: ref.companyId, questions, key, answer });
  if (!("person" in answer) || (await hasPermission(ctx, "contacts", "read"))) return values;
  // Every detail but the name, as in openSetupDocuments.
  const hidden = questions.flatMap((question) => (question.key === key && question.type === "person" ? question.details.map((detail) => detail.key) : []));
  return Object.fromEntries(Object.entries(values).map(([name, one]) => [name, hidden.includes(name) ? { ...one, value: HIDDEN_CONTACT_VALUE, sourceNote: null, idKey: null } : one]));
}
