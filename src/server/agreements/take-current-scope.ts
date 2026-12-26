import { z } from "zod";
import { SCOPE_CHANGED } from "@/lib/audit/scope-changed";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadScopeWordings } from "@/server/generation/agreement/load-scope-wordings";
import { lockGeneratedDocument } from "@/server/generation/versions/lock-generated-document";
import { requireVersionUnchanged } from "@/server/templates/require-version-unchanged";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { asJson } from "./agreement-values";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { assertNoLiveEnvelope } from "./assert-no-live-envelope";
import { readPlaceholders } from "./read-placeholders";
import { revertLetterToDraft } from "./revert-letter-to-draft";

const inputSchema = z.object({ agreementId: z.string().min(1).max(64), itemId: z.string().min(1).max(64), seenVersion: z.number().int() });

// Puts the wording Setup has now on one service of an agreement, because a person said so, when the agreed one cannot print; never otherwise. seenVersion: the version they were shown.
// Only while the agreement is a draft and its letter is in no envelope: what a client agreed to never changes. A letter that is final after a voided envelope goes back to draft, as with any
// other change of the agreement. The audit keeps the copy as it was, with the Word file it names: put back on the service, it prints again once that file is here.
export async function takeCurrentScope(ctx: Ctx, input: unknown): Promise<{ service: string }> {
  const data = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "billing", "update");
  assertPersonWrite(ctx);
  const db = getScopedDb(ctx);
  const agreement = await db.serviceAgreement.findFirst({ where: { id: data.agreementId }, select: { id: true, status: true, generatedDocumentId: true } });
  const item = agreement && (await db.serviceAgreementItem.findFirst({ where: { id: data.itemId, agreementId: agreement.id } }));
  if (!agreement || !item) throw new NotFoundError("Agreement not found.");
  assertAgreementDraft(agreement);
  const wording = (await loadScopeWordings(ctx, [item])).get(item.id);
  if (!wording || !("problem" in wording)) throw new ValidationError("The scope of work for " + item.variantNameSnapshot + " can be printed as it was agreed.");
  const { offer } = wording;
  if (!offer) throw new ValidationError("Setup has no wording for " + item.variantNameSnapshot + " that can be printed.");
  requireVersionUnchanged(data.seenVersion, offer.version, "scope of work");
  await db.$transaction(async (tx) => {
    // The letter's lock first, before any other row, as in updateAgreementDraft: no envelope can be sent with it in between.
    await lockGeneratedDocument(tx, ctx.workspaceId, agreement.generatedDocumentId);
    await assertNoLiveEnvelope(ctx, agreement.generatedDocumentId, tx);
    const now = await tx.serviceAgreement.findFirst({ where: { id: agreement.id }, select: { status: true } });
    assertAgreementDraft(now ?? agreement);
    // Only while it still holds what could not print: somebody may have saved the agreement since.
    const { count } = await tx.serviceAgreementItem.updateMany({
      where: { id: item.id, sowPartialId: item.sowPartialId, partialVersion: item.partialVersion, partialContentSnapshot: item.partialContentSnapshot },
      data: { partialVersion: offer.version, partialContentSnapshot: offer.content, partialPlaceholdersSnapshot: asJson(readPlaceholders(offer.placeholders)) },
    });
    if (count !== 1) throw new ConflictError("This agreement was changed by someone else. Reload it and try again.");
    const filingsClosed = await revertLetterToDraft(tx, ctx.workspaceId, agreement.generatedDocumentId);
    await writeAudit(tx, ctx, {
      action: SCOPE_CHANGED,
      resource: "billing",
      resourceId: agreement.id,
      summary: "Took the current scope of work for " + item.variantNameSnapshot + ", because the agreed one cannot be printed",
      before: { itemId: item.id, partialVersion: item.partialVersion, partialContentSnapshot: item.partialContentSnapshot, partialPlaceholdersSnapshot: asJson(item.partialPlaceholdersSnapshot) },
      after: { partialVersion: offer.version, letterUnlocked: filingsClosed !== null, sharePointFilingsClosed: filingsClosed ?? 0 },
    });
  });
  return { service: item.variantNameSnapshot };
}
