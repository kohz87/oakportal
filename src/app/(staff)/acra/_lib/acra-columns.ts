import type { AcraRow } from "./acra-row";

export interface AcraColumnDef {
  key: Exclude<keyof AcraRow, "href">;
  label: string;
  /** Widest weight (a number) or minimum width (text) in the table. */
  width: number | string;
  /** Off for the calculated FYE (worked out when the page is drawn) and for Level and Officers (stored as text, so they would sort 1, 10, 2). */
  sortable?: false;
}

// The columns of the ACRA records table and its CSV, in order. A column's key is its stored field, so it is also the ?sort= value.
export const ACRA_COLUMN_DEFS: readonly AcraColumnDef[] = [
  { key: "uen", label: "UEN", width: "7.5rem" },
  { key: "entityName", label: "Entity name", width: 30 },
  { key: "entityType", label: "Type", width: 14 },
  { key: "companyTypeDescription", label: "Company type", width: 22 },
  { key: "entityStatus", label: "Status", width: "7rem" },
  { key: "registrationIncorporateDate", label: "Incorporated", width: "7rem" },
  { key: "accountDueDate", label: "Accounts due", width: "7rem" },
  { key: "annualReturnDate", label: "Annual return", width: "7rem" },
  { key: "fye", label: "FYE (calculated)", width: "7.5rem", sortable: false },
  { key: "primarySsicCode", label: "Primary SSIC", width: 22 },
  { key: "secondarySsicCode", label: "Secondary SSIC", width: 22 },
  { key: "address", label: "Address", width: 28 },
  { key: "postalCode", label: "Postal code", width: "6rem" },
  { key: "block", label: "Block", width: "5rem" },
  { key: "streetName", label: "Street", width: 20 },
  { key: "levelNo", label: "Level", width: "5rem", sortable: false },
  { key: "unitNo", label: "Unit", width: "5rem" },
  { key: "buildingName", label: "Building", width: 20 },
  { key: "noOfOfficers", label: "Officers", width: "5rem", sortable: false },
  { key: "formerEntityName1", label: "Former name", width: 24 },
  { key: "uenOfAuditFirm1", label: "Audit firm UEN", width: "8rem" },
  { key: "dataAsOf", label: "Data as of", width: "7rem" },
];
