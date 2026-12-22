import { buildCsv } from "@/server/csv-export/build-csv";
import { ACRA_COLUMN_DEFS } from "./acra-columns";
import type { AcraRow } from "./acra-row";

// The ACRA register as CSV, with the columns the table has (rows come from buildAcraRow: type capitalised, dates as "27 Nov 2013").
export function buildAcraCsv(rows: readonly AcraRow[]): string {
  return buildCsv(
    ACRA_COLUMN_DEFS.map((column) => column.label),
    rows.map((row) => ACRA_COLUMN_DEFS.map((column) => row[column.key])),
  );
}
