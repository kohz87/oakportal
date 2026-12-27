import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { dateText } from "@/lib/labels/date-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { EFFECTIVE_DATE_KEY } from "@/lib/templates/agreement/is-signing-words";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadEffectiveDates } from "@/server/generation/agreement/load-effective-dates";
import { assertNotOutForSigning } from "@/server/generation/assert-not-out-for-signing";
import { loadLiveDocument } from "@/server/generation/load-live-document";
import { lockGeneratedDocument } from "@/server/generation/versions/lock-generated-document";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { asJson } from "./agreement-values";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { assertNoLiveEnvelope } from "./assert-no-live-envelope";
import { dayOf } from "./day-of";
import { findLetterBatchItem } from "./find-letter-batch-item";
import { revertLetterToDraft } from "./revert-letter-to-draft";

const inputSchema = z.object({ documentId: z.string().trim().min(1).max(64), day: dayOf("effective date"), unlock: z.boolean().default(false) });

// Puts the effective date somebody typed in a document into the agreement it is made for, when they press for it: never by itself, and only while the agreement has none. Checked, locked and recorded as any change of a
// draft agreement (update-agreement-draft.ts); the document itself is not touched.
// A finalised letter says something else then, so it is unlocked, which a person agrees to first (unlock): without that nothing changes and asks names the letter. unlocked names it once it is done.
export async function giveEffectiveDate(ctx: Ctx, input: unknown): Promise<{ agreementId: string; asks: string | null; unlocked: string | null }> {
  const { documentId, day, unlock } = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "generation", "read");
  await requirePermission(ctx, "billing", "update");
  assertPersonWrite(ctx);
  await loadLiveDocument(ctx, documentId);
  const scoped = getScopedDb(ctx);
  const agreementId = (await loadEffectiveDates(ctx, [documentId])).get(documentId)?.agreementId;
  const agreement = agreementId ? await scoped.serviceAgreement.findFirst({ where: { id: agreementId }, select: { id: true, status: true, generatedDocumentId: true } }) : null;
  if (!agreement) throw new NotFoundError("This document is made for no agreement.");
  assertAgreementDraft(agreement);
  await assertNoLiveEnvelope(ctx, agreement.generatedDocumentId);
  const letter = await findLetterBatchItem(ctx, agreement.generatedDocumentId);
  return scoped.$transaction(async (tx) => {
    // The letter's lock comes first, so an envelope with it cannot be sent in between.
    await lockGeneratedDocument(tx, ctx.workspaceId, agreement.generatedDocumentId);
    await assertNotOutForSigning(ctx, agreement.generatedDocumentId, { before: "changing the agreement", client: tx });
    const finalised = await tx.generatedDocument.findFirst({ where: { id: agreement.generatedDocumentId, status: "FINALIZED" }, select: { title: true } });
    if (finalised && !unlock) return { agreementId: agreement.id, asks: finalised.title, unlocked: null };
    const { count } = await tx.serviceAgreement.updateMany({ where: { id: agreement.id, status: "DRAFT", effectiveDate: null }, data: { effectiveDate: new Date(day + "T00:00:00.000Z") } });
    if (count !== 1) throw new ConflictError("The agreement was changed meanwhile. Reload the page to see its effective date.");
    const batch = await tx.documentGenerationBatch.findFirst({ where: { id: letter.batchId }, select: { masterFieldValues: true } });
    await tx.documentGenerationBatch.update({ where: { id: letter.batchId }, data: { masterFieldValues: asJson({ ...((batch?.masterFieldValues ?? {}) as object), [EFFECTIVE_DATE_KEY]: dateText(day) }) as Prisma.InputJsonValue } });
    const filingsClosed = await revertLetterToDraft(tx, ctx.workspaceId, agreement.generatedDocumentId);
    await writeAudit(tx, ctx, {
      action: "SERVICE_AGREEMENT_UPDATED",
      resource: "billing",
      resourceId: agreement.id,
      summary: "Put the effective date " + dateText(day) + " from a document into the service agreement draft",
      before: { effectiveDate: null },
      after: { effectiveDate: day, documentId, letterUnlocked: filingsClosed !== null, sharePointFilingsClosed: filingsClosed ?? 0 },
    });
    return { agreementId: agreement.id, asks: null, unlocked: filingsClosed !== null && finalised ? finalised.title : null };
  });
}
