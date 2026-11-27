import { buildCsv } from "@/server/csv-export/build-csv";
import { formatAcraDate } from "./format-acra-date";

export interface AcraCsvRow {
  uen: string;
  entityName: string;
  entityType: string | null;
  entityStatus: string;
  registrationIncorporateDate: string | null;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
}

const HEADER = ["UEN", "Entity name", "Type", "Status", "Incorporated", "Primary SSIC"];

// The ACRA register as CSV, with the columns the page shows (type capitalised, dates as "27 Nov 2013", SSIC code and description).
export function buildAcraCsv(rows: readonly AcraCsvRow[]): string {
  return buildCsv(
    HEADER,
    rows.map((row) => [
      row.uen,
      row.entityName,
      row.entityType ? row.entityType.charAt(0).toUpperCase() + row.entityType.slice(1).toLowerCase() : "",
      row.entityStatus,
      formatAcraDate(row.registrationIncorporateDate),
      [row.primarySsicCode, row.primarySsicDescription].filter(Boolean).join(" "),
    ]),
  );
}
