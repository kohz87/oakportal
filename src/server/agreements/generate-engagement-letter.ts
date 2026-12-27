import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { loadFieldNames } from "@/server/generation/live/load-field-names";
import { refreshLetterValues } from "@/server/generation/live/refresh-letter-values";
import { newerTemplateHelps } from "@/server/generation/sections/newer-template-helps";
import { renewBatchItem } from "@/server/generation/sections/renew-batch-item";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { gonePeopleText } from "@/lib/templates/agreement/gone-people-text";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { assertEngagementLetterTemplate } from "./assert-engagement-letter-template";
import { assertNoLiveEnvelope } from "./assert-no-live-envelope";
import { findLetterBatchItem } from "./find-letter-batch-item";
import { listGonePeople } from "./list-gone-people";
import { agreementRefSchema } from "./schemas";
import { storedAgreementPeople } from "./stored-agreement-people";

const letterSchema = agreementRefSchema.extend({ addJoined: z.boolean().default(false) });

// Renders the engagement letter from the current draft agreement. Each call brings a draft letter up to date with the agreement: a letter with
// live fields has its values read again and keeps what was written in it, and people says who was taken out of it because they left the company and who joined it since;
// those (joined) are put in with addJoined. people also names whom the agreement still has though they are gone (list-gone-people.ts). Any other is made again. A finalised letter is not touched.
export async function generateEngagementLetter(
  ctx: Ctx,
  input: unknown,
): Promise<{ status: "GENERATED" | "FAILED"; missing: string[]; blank: string[]; names: Record<string, string>; message: string; people: string; left: string[]; joined: string[] }> {
  const data = parseOrThrow(letterSchema, input);
  await requirePermission(ctx, "billing", "update");
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const scoped = getScopedDb(ctx);
  const agreement = await scoped.serviceAgreement.findFirst({
    where: { id: data.agreementId },
    select: { id: true, status: true, generatedDocumentId: true, primaryCompanyId: true, authorizedRepresentativeSnapshots: true, signerContactIds: true },
  });
  if (!agreement) throw new NotFoundError("Agreement not found.");
  assertAgreementDraft(agreement);
  await assertNoLiveEnvelope(ctx, agreement.generatedDocumentId);
  const document = await scoped.generatedDocument.findFirst({
    where: { id: agreement.generatedDocumentId },
    select: { status: true },
  });
  if (!document) throw new NotFoundError("The engagement letter could not be found.");
  if (document.status !== "DRAFT") {
    throw new ConflictError("The engagement letter is final. Unlock it in generated documents to regenerate it.");
  }
  const refreshed = await refreshLetterValues(ctx, agreement.generatedDocumentId, { addJoined: data.addJoined });
  const letter = await findLetterBatchItem(ctx, agreement.generatedDocumentId);
  // A letter that couldn't be made from the text it was started with is made from its template as it is now: nobody has written in it yet.
  if (!refreshed && (await newerTemplateHelps(ctx, { batchId: letter.batchId, itemId: letter.id })) !== null) {
    // By the checks of a new agreement: this one, and those of a new batch (renew-batch-item.ts).
    await assertEngagementLetterTemplate(ctx, letter.templateId);
    await renewBatchItem(ctx, { batchId: letter.batchId, itemId: letter.id });
  }
  const result = refreshed ? { status: "GENERATED" as const, ...refreshed } : await generateBatchItem(ctx, { batchId: letter.batchId, itemId: letter.id });
  if (result.status === "FAILED") {
    throw new ValidationError(result.message || "The engagement letter could not be generated.");
  }
  await scoped.$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: "SERVICE_AGREEMENT_LETTER_GENERATED",
      resource: "billing",
      resourceId: agreement.id,
      summary: "Generated the engagement letter" + (result.missing.length ? " (" + countNoun(result.missing.length, "placeholder") + " missing)" : ""),
    }),
  );
  const gone = gonePeopleText(await listGonePeople(ctx, agreement.primaryCompanyId, storedAgreementPeople(agreement)));
  const people = [refreshed?.people, gone && gone + " Choose who takes their place under Edit draft."].filter(Boolean).join(" ");
  return { status: result.status, missing: result.missing, blank: result.blank, names: await loadFieldNames(ctx, agreement.generatedDocumentId, [...result.missing, ...result.blank]), message: result.message, people, left: refreshed?.left ?? [], joined: refreshed?.joined ?? [] };
}
