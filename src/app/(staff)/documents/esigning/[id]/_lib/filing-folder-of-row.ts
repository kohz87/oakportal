import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";

// Where one SharePoint filing went, in words: the company's folder and the year, or "Ad hoc signing" and the year.
// The year is the last part of the path, shown only when it is a year (filings brought over from Oakcloud keep their own paths).
export function filingFolderOfRow(row: EnvelopeFilingRow, companyName: string | null): string {
  const year = row.relativePath?.split("/").pop() ?? "";
  const tail = /^\d{4}$/.test(year) ? " › " + year : "";
  const folder = row.folderName ?? companyName;
  return row.destinationKind === "INTENDED" && folder ? "Clients › " + folder + " › Signed documents" + tail : "Ad hoc signing" + tail;
}
