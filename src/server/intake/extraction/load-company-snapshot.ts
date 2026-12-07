import { NotFoundError } from "@/lib/errors";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import type { CompanySnapshot } from "./bizfile-field-drafts";

// The live company and its current registered address, in the shape the BizFile drafts compare against.
export async function loadCompanySnapshot(tx: ScopedTx, companyId: string): Promise<{ uen: string; snapshot: CompanySnapshot }> {
  const company = await tx.company.findFirst({
    where: { id: companyId, deletedAt: null },
    select: {
      uen: true,
      name: true,
      entityType: true,
      status: true,
      incorporationDate: true,
      registrationDate: true,
      primarySsicCode: true,
      primarySsicDescription: true,
    },
  });
  if (!company) throw new NotFoundError("Company not found.");
  const address = await tx.companyAddress.findFirst({
    where: { companyId, addressType: "REGISTERED_OFFICE", isCurrent: true },
    select: { block: true, streetName: true, level: true, unit: true, buildingName: true, postalCode: true },
  });
  return {
    uen: company.uen,
    snapshot: {
      name: company.name,
      entityType: company.entityType,
      status: company.status,
      incorporationDate: company.incorporationDate ? company.incorporationDate.toISOString().slice(0, 10) : null,
      registrationDate: company.registrationDate ? singaporeDayKey(company.registrationDate) : null,
      primarySsicCode: company.primarySsicCode,
      primarySsicDescription: company.primarySsicDescription,
      registeredAddress: address
        ? {
            block: address.block,
            streetName: address.streetName,
            level: address.level,
            unit: address.unit,
            buildingName: address.buildingName,
            postalCode: address.postalCode,
          }
        : null,
    },
  };
}
