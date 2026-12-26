import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { lockGeneratedDocument } from "@/server/generation/versions/lock-generated-document";
import { asJson } from "./agreement-values";
import { assertNoLiveEnvelope } from "./assert-no-live-envelope";
import { revertLetterToDraft } from "./revert-letter-to-draft";

type ScopeCopy = { partialVersion: number; partialContentSnapshot: string; partialPlaceholdersSnapshot: unknown };
type Change = {
  agreement: { id: string; status: string; generatedDocumentId: string };
  /** The service as it was read. */
  item: ScopeCopy & { id: string; sowPartialId: string };
  copy: ScopeCopy;
  audit: { action: string; summary: string };
};

// Puts another copy of its scope of work on one service, in one transaction. A draft is refused while its letter is in an envelope that is not voided, and a letter that is final after a
// voided one goes back to draft, as with any other change of the agreement. In effect, no letter is touched: only documents made later print the new copy. The audit keeps the copy
// from before, with the Word file it names, and what the agreement was then (findTakenScopes reads both).
export async function putScopeCopy(ctx: Ctx, { agreement, item, copy, audit }: Change): Promise<void> {
  const isDraft = agreement.status === "DRAFT";
  const columns = (one: ScopeCopy) => ({ partialVersion: one.partialVersion, partialContentSnapshot: one.partialContentSnapshot, partialPlaceholdersSnapshot: asJson(one.partialPlaceholdersSnapshot) as Prisma.InputJsonValue });
  await getScopedDb(ctx).$transaction(async (tx) => {
    // The letter's lock first, before any other row, as in updateAgreementDraft: no envelope can be sent with it in between.
    await lockGeneratedDocument(tx, ctx.workspaceId, agreement.generatedDocumentId);
    if (isDraft) await assertNoLiveEnvelope(ctx, agreement.generatedDocumentId, tx);
    const now = await tx.serviceAgreement.findFirst({ where: { id: agreement.id }, select: { status: true } });
    // Only while it still holds what the person was shown: somebody may have saved, activated or cancelled the agreement since.
    const { count } = await tx.serviceAgreementItem.updateMany({
      where: { id: item.id, sowPartialId: item.sowPartialId, partialVersion: item.partialVersion, partialContentSnapshot: item.partialContentSnapshot },
      data: columns(copy),
    });
    if (count !== 1 || now?.status !== agreement.status) throw new ConflictError("This agreement was changed by someone else. Reload it and try again.");
    const filingsClosed = isDraft ? await revertLetterToDraft(tx, ctx.workspaceId, agreement.generatedDocumentId) : null;
    await writeAudit(tx, ctx, {
      ...audit,
      resource: "billing",
      resourceId: agreement.id,
      before: { itemId: item.id, sowPartialId: item.sowPartialId, ...columns(item) },
      after: { partialVersion: copy.partialVersion, agreementStatus: agreement.status, letterUnlocked: filingsClosed !== null, sharePointFilingsClosed: filingsClosed ?? 0 },
    });
  });
}
