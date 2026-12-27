import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertMayPickContacts } from "./assert-may-pick-contacts";
import { assertEngagementLetterTemplate } from "./assert-engagement-letter-template";
import { agreementMasterValues } from "./agreement-master-values";
import { asJson } from "./agreement-values";
import { prepareDraftItems } from "./prepare-draft-items";
import { resolveAgreementEntities } from "./resolve-agreement-entities";
import { resolveRepresentatives } from "./resolve-representatives";
import { createAgreementSchema } from "./schemas";
import { writeAgreementEntities } from "./write-agreement-entities";
import { writeAgreementItems } from "./write-agreement-items";

// Starts a service agreement for a company: the engagement letter draft (one generation document), the companies it
// covers, the authorised representatives and signers, and the items with their fee lines. Nothing is sent or billed.
export async function createAgreementDraft(
  ctx: Ctx,
  input: unknown,
): Promise<{ agreementId: string; generatedDocumentId: string }> {
  const data = parseOrThrow(createAgreementSchema, input);
  await requirePermission(ctx, "billing", "create");
  assertPersonWrite(ctx);
  await assertEngagementLetterTemplate(ctx, data.templateId);
  const entities = await resolveAgreementEntities(ctx, data.primaryCompanyId, data.relatedCompanyIds);
  const entityIds = entities.map((entity) => entity.companyId);
  await assertMayPickContacts(ctx, [...data.representativeOfficerIds, ...data.signerOfficerIds]);
  const people = await resolveRepresentatives(ctx, data.primaryCompanyId, data.representativeOfficerIds, data.signerOfficerIds);
  const prepared = await prepareDraftItems(ctx, data.items, entityIds);

  const started = await startGenerationBatch(ctx, {
    templateIds: [data.templateId],
    companyIds: [data.primaryCompanyId],
    masterValues: agreementMasterValues(data),
  });
  const generatedDocumentId = started.items[0]?.documentId;
  if (!generatedDocumentId) throw new ValidationError("The engagement letter could not be started. Check the template.");

  const scoped = getScopedDb(ctx);
  try {
    const agreementId = await scoped.$transaction(async (tx) => {
      const agreement = await tx.serviceAgreement.create({
        data: {
          workspaceId: ctx.workspaceId,
          generatedDocumentId,
          primaryCompanyId: data.primaryCompanyId,
          authorizedRepresentativeSnapshots: asJson(people.representatives),
          signerContactIds: asJson(people.signers.map((signer) => signer.id)),
          agreementDate: new Date(data.agreementDate + "T00:00:00.000Z"),
          effectiveDate: data.effectiveDate ? new Date(data.effectiveDate + "T00:00:00.000Z") : null,
          termMonths: data.termMonths,
          status: "DRAFT",
        },
        select: { id: true },
      });
      const entityMap = await writeAgreementEntities(tx, ctx, agreement.id, entities);
      await writeAgreementItems(tx, ctx, agreement.id, prepared.items, entityMap, prepared.snapshots);
      await writeAudit(tx, ctx, {
        action: "SERVICE_AGREEMENT_CREATED",
        resource: "billing",
        resourceId: agreement.id,
        summary: "Drafted service agreement for " + entities.map((entity) => entity.name).join(", "),
        after: { items: prepared.items.length, companies: entities.length, termMonths: data.termMonths } as Prisma.InputJsonValue,
      });
      return agreement.id;
    });
    return { agreementId, generatedDocumentId };
  } catch (err) {
    // The letter was started before the agreement was saved; retire it so no orphan draft is left behind.
    await scoped.generatedDocument.updateMany({ where: { id: generatedDocumentId }, data: { deletedAt: new Date(), discardedBySystem: true } });
    throw err;
  }
}
