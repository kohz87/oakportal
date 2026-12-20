import type { Prisma } from "@/generated/prisma/client";
import type { MappedAcraRow } from "./map-acra-csv-row";

export type AcraStoredRow = Omit<Prisma.AcraEntityCreateManyInput, "workspaceId">;

// The row as it is stored: an optional column that is empty in the CSV is null (the schema's String?), while the required columns
// (UEN, names, status, type, data-as-of) stay text.
export function toStoredAcraRow(row: MappedAcraRow, dataAsOf: string): AcraStoredRow {
  const orNull = (value: string): string | null => (value === "" ? null : value);
  return {
    uen: row.uen,
    entityName: row.entityName,
    entityStatus: row.entityStatus,
    entityType: row.entityType,
    dataAsOf,
    companyTypeDescription: orNull(row.companyTypeDescription),
    registrationIncorporateDate: orNull(row.registrationIncorporateDate),
    block: orNull(row.block),
    streetName: orNull(row.streetName),
    levelNo: orNull(row.levelNo),
    unitNo: orNull(row.unitNo),
    buildingName: orNull(row.buildingName),
    postalCode: orNull(row.postalCode),
    address: orNull(row.address),
    accountDueDate: orNull(row.accountDueDate),
    annualReturnDate: orNull(row.annualReturnDate),
    primarySsicCode: orNull(row.primarySsicCode),
    primarySsicDescription: orNull(row.primarySsicDescription),
    secondarySsicCode: orNull(row.secondarySsicCode),
    secondarySsicDescription: orNull(row.secondarySsicDescription),
    noOfOfficers: orNull(row.noOfOfficers),
    formerEntityName1: orNull(row.formerEntityName1),
    uenOfAuditFirm1: orNull(row.uenOfAuditFirm1),
  };
}
