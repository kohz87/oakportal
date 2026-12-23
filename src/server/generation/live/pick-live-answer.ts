import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { documentRefSchema } from "../schemas";
import { openLiveDraft } from "./open-live-draft";
import { pickedAnswer, pickedAnswerShape, type PickedValue } from "./picked-answer";

const inputSchema = documentRefSchema.extend(pickedAnswerShape);

// The values one picked person or fee gives a live draft (pickedAnswer). Nothing is saved; the page puts them in the text and saves with the rest.
export async function pickLiveAnswer(ctx: Ctx, input: unknown): Promise<Record<string, PickedValue>> {
  const { documentId, key, answer } = parseOrThrow(inputSchema, input);
  const { doc, live } = await openLiveDraft(ctx, documentId);
  if (!doc.companyId) throw new ConflictError("This document has no company to pick from. Reload the page.");
  return pickedAnswer(ctx, { companyId: doc.companyId, questions: splitCompanyQuestions(liveFieldSpecs(live.state)).questions, key, answer });
}
