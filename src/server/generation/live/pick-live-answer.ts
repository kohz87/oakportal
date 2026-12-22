import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import type { LiveField } from "@/lib/live-doc/live-state-schema";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PERSON_ORIGINS } from "@/lib/templates/company-answers/company-answer-types";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { fieldKeySchema } from "@/lib/templates/sections/oak-node-schemas";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertDraftDocument } from "../assert-draft-document";
import { loadLiveDocument } from "../load-live-document";
import { documentRefSchema } from "../schemas";
import { checkCompanyAnswers } from "../sources/check-company-answers";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { readStoredLive } from "./read-stored-live";

const inputSchema = documentRefSchema.extend({
  key: fieldKeySchema,
  answer: z.union([z.strictObject({ person: z.string().max(100), origin: z.enum(PERSON_ORIGINS).optional() }), z.strictObject({ fee: z.string().max(64) })]),
});

export type PickedValue = Pick<LiveField, "value" | "source" | "sourceNote" | "idKey">;

// The values one picked person or fee gives a live document, by field: the name and their other details, or the amount. ID numbers are
// masked. A person who has left the company's list since the page was opened is refused by name. Nothing is saved; the page puts them in the text and saves with the rest.
export async function pickLiveAnswer(ctx: Ctx, input: unknown): Promise<Record<string, PickedValue>> {
  const { documentId, key, answer } = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  assertDraftDocument(doc);
  const live = readStoredLive(doc);
  const companyId = doc.companyId;
  if (!live || !companyId) throw new ConflictError("This document has no company to pick from. Reload the page.");
  const questions = splitCompanyQuestions(liveFieldSpecs(live.state)).questions.filter((question) => question.key === key);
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
