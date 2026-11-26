import type { ServiceFamily } from "@/generated/prisma/client";
import type { ServiceVariantDto } from "./to-service-variant-dto";

export type ServiceFamilyDto = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  displayColor: string;
  displayOrder: number;
  isActive: boolean;
  archivedAt: Date | null;
  variants: ServiceVariantDto[];
};

export function toServiceFamilyDto(row: ServiceFamily, variants: ServiceVariantDto[] = []): ServiceFamilyDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    displayColor: row.displayColor,
    displayOrder: row.displayOrder,
    isActive: row.isActive,
    archivedAt: row.deletedAt,
    variants,
  };
}
