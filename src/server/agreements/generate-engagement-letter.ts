import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { assertNoLiveEnvelope } from "./assert-no-live-envelope";
import { findLetterBatchItem } from "./find-letter-batch-item";
import { agreementRefSchema } from "./schemas";

// Renders the engagement letter from the current draft. Each call re-renders a draft letter, so it always reflects
// the latest edits. A finalised letter is not re-rendered.
export async function generateEngagementLetter(
  ctx: Ctx,
  input: unknown,
): Promise<{ status: "GENERATED" | "FAILED"; missing: string[]; message: string }> {
  const data = parseOrThrow(agreementRefSchema, input);
  await requirePermission(ctx, "billing", "update");
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const scoped = getScopedDb(ctx);
  const agreement = await scoped.serviceAgreement.findFirst({
    where: { id: data.agreementId },
    select: { id: true, status: true, generatedDocumentId: true },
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
  const letter = await findLetterBatchItem(ctx, agreement.generatedDocumentId);
  const result = await generateBatchItem(ctx, { batchId: letter.batchId, itemId: letter.id });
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
  return { status: result.status, missing: result.missing, message: result.message };
}
