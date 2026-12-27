import type { AuthorizedRepresentativeSnapshot } from "./representative-types";
import { storedAgreementPeople } from "./stored-agreement-people";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { PlaceholderRef } from "./variant-snapshot-types";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";
import type { TieredPricing } from "@/server/billing/tiered/tiered-pricing-types";
import type { AgreementRow } from "./load-agreement-row";

export type AgreementFeeView = {
  id: string;
  companyId: string;
  companyName: string;
  description: string;
  amountCents: number;
  currency: string;
  displayOrder: number;
  billingFrequency: string;
  customFrequencyLabel: string | null;
  billingStartDate: string;
  billingTiming: "PREPAID" | "POSTPAID";
  postpaidTrigger: string | null;
  tieredPricing: TieredPricing | null;
  isIncluded: boolean;
};

export type AgreementItemView = {
  id: string;
  serviceVariantId: string;
  familyName: string;
  variantName: string;
  serviceCadence: string;
  startDate: string;
  endDate: string | null;
  fieldValues: Record<string, string>;
  requiredFields: PlaceholderRef[];
  entityCompanyIds: string[];
  feeLines: AgreementFeeView[];
};

export type AgreementView = {
  id: string;
  status: "DRAFT" | "EFFECTIVE" | "CANCELLED";
  primaryCompanyId: string;
  primaryCompanyName: string;
  agreementDate: string;
  effectiveDate: string | null;
  termMonths: number;
  signedAt: string | null;
  activatedAt: string | null;
  cancelledAt: string | null;
  activationStatus: string;
  activationLastError: string | null;
  generatedDocumentId: string;
  documentTitle: string;
  documentStatus: string;
  documentMadeAt: string;
  letterReady: boolean;
  /** The letter has been made, also when its PDF could not be. */
  letterHasText: boolean;
  representatives: AuthorizedRepresentativeSnapshot[];
  signerOfficerIds: string[];
  entities: { companyId: string; name: string; uen: string }[];
  items: AgreementItemView[];
  liveServiceCount: number;
  /** The names of the services that are not ended; terminating the agreement ends these. */
  liveServiceNames: string[];
};

// Maps the loaded row to the plain view the screens use: dates as day keys, money as cents, no Date objects.
export function toAgreementView(row: AgreementRow): AgreementView {
  const requiredOf = (value: unknown): PlaceholderRef[] =>
    Array.isArray(value) ? (value as PlaceholderRef[]).filter((p) => p.required === true) : [];
  const people = storedAgreementPeople(row);
  return {
    id: row.id,
    status: row.status,
    primaryCompanyId: row.primaryCompany.id,
    primaryCompanyName: row.primaryCompany.name,
    agreementDate: storedDayKey(row.agreementDate),
    effectiveDate: row.effectiveDate ? storedDayKey(row.effectiveDate) : null,
    termMonths: row.termMonths,
    signedAt: row.signedAt?.toISOString() ?? null,
    activatedAt: row.activatedAt?.toISOString() ?? null,
    cancelledAt: row.cancelledAt?.toISOString() ?? null,
    activationStatus: row.activationStatus,
    activationLastError: row.activationLastError,
    generatedDocumentId: row.generatedDocument.id,
    documentTitle: row.generatedDocument.title,
    documentStatus: row.generatedDocument.status,
    documentMadeAt: row.generatedDocument.madeAt.toISOString(),
    letterReady: row.generatedDocument.pdfFileId !== null,
    letterHasText: row.generatedDocument.hasText,
    representatives: people.representatives,
    signerOfficerIds: people.signerIds,
    entities: row.entities.map((entity) => ({ companyId: entity.companyId, name: entity.nameSnapshot, uen: entity.uenSnapshot })),
    items: row.items.map((item) => ({
      id: item.id,
      serviceVariantId: item.serviceVariantId,
      familyName: item.familyNameSnapshot,
      variantName: item.variantNameSnapshot,
      serviceCadence: item.serviceCadence,
      startDate: storedDayKey(item.startDate),
      endDate: item.endDate ? storedDayKey(item.endDate) : null,
      fieldValues: (item.fieldValues ?? {}) as Record<string, string>,
      requiredFields: requiredOf(item.partialPlaceholdersSnapshot),
      entityCompanyIds: item.entityLinks.map((link) => link.agreementEntity.companyId),
      feeLines: item.feeLines.map((fee) => ({
        id: fee.id,
        companyId: fee.agreementEntity.companyId,
        companyName: fee.agreementEntity.nameSnapshot,
        description: fee.description,
        amountCents: Number(fee.amountCents),
        currency: fee.currency,
        displayOrder: fee.displayOrder,
        billingFrequency: fee.billingFrequency,
        customFrequencyLabel: fee.customFrequencyLabel,
        billingStartDate: fee.billingStartDate ? storedDayKey(fee.billingStartDate) : storedDayKey(item.startDate),
        billingTiming: fee.billingTiming,
        postpaidTrigger: fee.postpaidTrigger,
        tieredPricing: parseTieredPricing(fee.tieredPricing),
        isIncluded: fee.isIncluded,
      })),
    })),
    liveServiceCount: row.clientServices.filter((service) => service.status !== "ENDED").length,
    liveServiceNames: row.clientServices.filter((service) => service.status !== "ENDED").map((service) => service.serviceName),
  };
}
