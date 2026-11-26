import type { ServiceVariant } from "@/generated/prisma/client";
import type { VariantRuleLinkDto } from "./to-variant-rule-link-dto";

export type ServiceVariantDto = {
  id: string;
  familyId: string;
  code: string;
  name: string;
  description: string | null;
  serviceCadence: string;
  customCadenceLabel: string | null;
  displayOrder: number;
  monitoringProfiles: string[];
  version: number;
  isActive: boolean;
  archivedAt: Date | null;
  ruleLinks: VariantRuleLinkDto[];
};

export function toServiceVariantDto(row: ServiceVariant, ruleLinks: VariantRuleLinkDto[] = []): ServiceVariantDto {
  return {
    id: row.id,
    familyId: row.familyId,
    code: row.code,
    name: row.name,
    description: row.description,
    serviceCadence: row.serviceCadence,
    customCadenceLabel: row.customCadenceLabel,
    displayOrder: row.displayOrder,
    monitoringProfiles: [...row.monitoringProfiles],
    version: row.version,
    isActive: row.isActive,
    archivedAt: row.deletedAt,
    ruleLinks,
  };
}
