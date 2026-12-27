import type { BillingFrequency, BillingTiming, Prisma, ServiceAgreementActivationStatus, ServiceCadence } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Scoped reads cannot include relations, so the agreement is assembled from flat queries below.
export type AgreementRow = {
  id: string;
  status: "DRAFT" | "EFFECTIVE" | "CANCELLED";
  primaryCompanyId: string;
  generatedDocumentId: string;
  agreementDate: Date;
  effectiveDate: Date | null;
  termMonths: number;
  signedAt: Date | null;
  activatedAt: Date | null;
  cancelledAt: Date | null;
  activationStatus: ServiceAgreementActivationStatus;
  activationLastError: string | null;
  signingEnvelopeId: string | null;
  authorizedRepresentativeSnapshots: unknown;
  signerContactIds: unknown;
  primaryCompany: { id: string; name: string; uen: string };
  generatedDocument: { id: string; title: string; status: string; madeAt: Date; pdfFileId: string | null; hasText: boolean };
  entities: { id: string; companyId: string; nameSnapshot: string; uenSnapshot: string; displayOrder: number }[];
  items: AgreementRowItem[];
  clientServices: { id: string; status: string; serviceName: string }[];
};

export type AgreementRowItem = {
  id: string;
  serviceVariantId: string;
  familyNameSnapshot: string;
  variantNameSnapshot: string;
  serviceCadence: ServiceCadence;
  customCadenceLabel: string | null;
  startDate: Date;
  endDate: Date | null;
  fieldValues: unknown;
  sowPartialId: string;
  partialVersion: number;
  createdAt: Date;
  partialContentSnapshot: string;
  partialPlaceholdersSnapshot: unknown;
  entityLinks: { agreementEntity: { companyId: string } }[];
  feeLines: {
    id: string;
    description: string;
    amountCents: bigint;
    currency: string;
    billingFrequency: BillingFrequency;
    customFrequencyLabel: string | null;
    billingStartDate: Date | null;
    billingTiming: BillingTiming;
    postpaidTrigger: string | null;
    tieredPricing: Prisma.JsonValue | null;
    isIncluded: boolean;
    displayOrder: number;
    agreementEntity: { companyId: string; nameSnapshot: string };
  }[];
};

// One agreement with its companies, items (with their companies and fee lines), letter and live services.
export async function loadAgreementRow(ctx: Ctx, agreementId: string): Promise<AgreementRow | null> {
  const scoped = getScopedDb(ctx);
  const agreement = await scoped.serviceAgreement.findFirst({ where: { id: agreementId } });
  if (!agreement) return null;
  const [primaryCompany, letter, written, entities, items, clientServices] = await Promise.all([
    scoped.company.findFirst({ where: { id: agreement.primaryCompanyId }, select: { id: true, name: true, uen: true } }),
    scoped.generatedDocument.findFirst({
      where: { id: agreement.generatedDocumentId },
      select: { id: true, title: true, status: true, createdAt: true, pdfFileId: true },
    }),
    scoped.generatedDocument.count({ where: { id: agreement.generatedDocumentId, content: { not: "" } } }),
    scoped.serviceAgreementEntity.findMany({
      where: { agreementId },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    }),
    scoped.serviceAgreementItem.findMany({
      where: { agreementId },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    }),
    scoped.clientService.findMany({
      where: { agreementId, deletedAt: null },
      select: { id: true, status: true, serviceName: true },
      orderBy: { serviceName: "asc" },
    }),
  ]);
  if (!primaryCompany || !letter) return null;
  const itemIds = items.map((item) => item.id);
  const [links, fees] = itemIds.length
    ? await Promise.all([
        scoped.serviceAgreementItemEntity.findMany({ where: { itemId: { in: itemIds } } }),
        scoped.serviceAgreementFeeLine.findMany({
          where: { itemId: { in: itemIds } },
          orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
        }),
      ])
    : [[], []];
  const entityById = new Map(entities.map((entity) => [entity.id, entity]));
  const entityOf = (id: string) => {
    const entity = entityById.get(id);
    if (!entity) throw new Error("Agreement entity " + id + " is missing.");
    return entity;
  };
  return {
    id: agreement.id,
    status: agreement.status,
    primaryCompanyId: agreement.primaryCompanyId,
    generatedDocumentId: agreement.generatedDocumentId,
    agreementDate: agreement.agreementDate,
    effectiveDate: agreement.effectiveDate,
    termMonths: agreement.termMonths,
    signedAt: agreement.signedAt,
    activatedAt: agreement.activatedAt,
    cancelledAt: agreement.cancelledAt,
    activationStatus: agreement.activationStatus,
    activationLastError: agreement.activationLastError,
    signingEnvelopeId: agreement.signingEnvelopeId,
    authorizedRepresentativeSnapshots: agreement.authorizedRepresentativeSnapshots,
    signerContactIds: agreement.signerContactIds,
    primaryCompany,
    generatedDocument: { ...letter, madeAt: letter.createdAt, hasText: written > 0 },
    entities,
    clientServices,
    items: items.map((item) => ({
      ...item,
      entityLinks: links
        .filter((link) => link.itemId === item.id)
        .map((link) => ({ agreementEntity: { companyId: entityOf(link.agreementEntityId).companyId } })),
      feeLines: fees
        .filter((fee) => fee.itemId === item.id)
        .map((fee) => {
          const entity = entityOf(fee.agreementEntityId);
          return { ...fee, agreementEntity: { companyId: entity.companyId, nameSnapshot: entity.nameSnapshot } };
        }),
    })),
  };
}
