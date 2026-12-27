import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { agreementMasterValues } from "./agreement-master-values";
import { asJson } from "./agreement-values";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { assertMayPickContacts } from "./assert-may-pick-contacts";
import { assertNoLiveEnvelope } from "./assert-no-live-envelope";
import { findLetterBatchItem } from "./find-letter-batch-item";
import { listGonePeople } from "./list-gone-people";
import { loadFeesForAudit } from "./load-fees-for-audit";
import { prepareDraftItems } from "./prepare-draft-items";
import { assertNotOutForSigning } from "@/server/generation/assert-not-out-for-signing";
import { lockGeneratedDocument } from "@/server/generation/versions/lock-generated-document";
import { revertLetterToDraft } from "./revert-letter-to-draft";
import { resolveAgreementEntities } from "./resolve-agreement-entities";
import { resolveRepresentatives } from "./resolve-representatives";
import { updateAgreementDraftSchema } from "./schemas";
import { storedAgreementPeople } from "./stored-agreement-people";
import { writeAgreementEntities } from "./write-agreement-entities";
import { writeAgreementItems } from "./write-agreement-items";

// Saves the draft's dates, people, companies, services, field values and fee lines. The letter's batch values are
// updated too, so the next render of the letter uses them. Refused once the letter is out for signing. A finalised letter (left over from a voided envelope) goes back to draft.
// Somebody it names who is gone since (list-gone-people.ts) stays as they are stored until they are taken off, so that everything else can still be saved; nobody who is gone can be put in anew.
export async function updateAgreementDraft(ctx: Ctx, input: unknown): Promise<{ agreementId: string }> {
  const data = parseOrThrow(updateAgreementDraftSchema, input);
  await requirePermission(ctx, "billing", "update");
  assertPersonWrite(ctx);
  const scoped = getScopedDb(ctx);
  const agreement = await scoped.serviceAgreement.findFirst({
    where: { id: data.agreementId },
    select: { id: true, status: true, primaryCompanyId: true, generatedDocumentId: true, authorizedRepresentativeSnapshots: true, signerContactIds: true },
  });
  if (!agreement) throw new NotFoundError("Agreement not found.");
  assertAgreementDraft(agreement);
  await assertNoLiveEnvelope(ctx, agreement.generatedDocumentId);

  const entities = await resolveAgreementEntities(ctx, agreement.primaryCompanyId, data.relatedCompanyIds);
  const stored = storedAgreementPeople(agreement);
  await assertMayPickContacts(ctx, [...data.representativeOfficerIds, ...data.signerOfficerIds], [...stored.representatives.map(({ id }) => id), ...stored.signerIds]);
  const gone = await listGonePeople(ctx, agreement.primaryCompanyId, stored);
  const isGone = (id: string) => gone.some((one) => one.id === id);
  const goneReps = stored.representatives.filter(({ id }) => isGone(id));
  const staysGone = (id: string) => isGone(id) && stored.signerIds.includes(id);
  const people = await resolveRepresentatives(ctx, agreement.primaryCompanyId, data.representativeOfficerIds.filter((id) => !goneReps.some((one) => one.id === id)), data.signerOfficerIds.filter((id) => !staysGone(id)));
  const representatives = data.representativeOfficerIds.map((id) => [...people.representatives, ...goneReps].find((one) => one.id === id)!);
  const prepared = await prepareDraftItems(ctx, data.items, entities.map((entity) => entity.companyId));
  const letter = await findLetterBatchItem(ctx, agreement.generatedDocumentId);

  await scoped.$transaction(async (tx) => {
    // Saving the draft unlocks a finalised letter, which must not happen while the client is still signing it. The letter's lock comes
    // first, before any other row, so an envelope with it cannot be sent in between.
    await lockGeneratedDocument(tx, ctx.workspaceId, agreement.generatedDocumentId);
    await assertNotOutForSigning(ctx, agreement.generatedDocumentId, { before: "changing the agreement", client: tx });
    await tx.serviceAgreement.update({
      where: { id: agreement.id },
      data: {
        authorizedRepresentativeSnapshots: asJson(representatives),
        signerContactIds: asJson(data.signerOfficerIds),
        agreementDate: new Date(data.agreementDate + "T00:00:00.000Z"),
        effectiveDate: data.effectiveDate ? new Date(data.effectiveDate + "T00:00:00.000Z") : null,
        termMonths: data.termMonths,
      },
    });
    const feesBefore = await loadFeesForAudit(tx, agreement.id);
    const entityMap = await writeAgreementEntities(tx, ctx, agreement.id, entities);
    await writeAgreementItems(tx, ctx, agreement.id, prepared.items, entityMap, prepared.snapshots);
    await tx.documentGenerationBatch.update({
      where: { id: letter.batchId },
      data: { masterFieldValues: asJson(agreementMasterValues(data)) as Prisma.InputJsonValue },
    });
    const filingsClosed = await revertLetterToDraft(tx, ctx.workspaceId, agreement.generatedDocumentId);
    await writeAudit(tx, ctx, {
      action: "SERVICE_AGREEMENT_UPDATED",
      resource: "billing",
      resourceId: agreement.id,
      summary: "Updated the service agreement draft",
      before: { fees: feesBefore },
      after: { fees: await loadFeesForAudit(tx, agreement.id), items: prepared.items.length, companies: entities.length, letterUnlocked: filingsClosed !== null, sharePointFilingsClosed: filingsClosed ?? 0 } as Prisma.InputJsonValue,
    });
  });
  return { agreementId: agreement.id };
}
