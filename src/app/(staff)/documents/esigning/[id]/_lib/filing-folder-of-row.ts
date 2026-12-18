import { DEFAULT_CLIENTS_FOLDER } from "@/lib/graph/graph-constants";
import { linkedFolderLabel } from "@/lib/sharepoint/linked-folder-label";
import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";

// Where one SharePoint filing went, in words: the company's folder (from the clients folder down, else its name alone) and the year, or "Ad hoc signing" and the year.
// The year is the last part of the path, shown only when it is a year (filings brought over from Oakcloud keep their own paths).
export function filingFolderOfRow(row: EnvelopeFilingRow, companyName: string | null, clientsFolder: string = DEFAULT_CLIENTS_FOLDER): string {
  const year = row.relativePath?.split("/").pop() ?? "";
  const tail = /^\d{4}$/.test(year) ? " › " + year : "";
  const folder = row.folderName ?? companyName;
  return row.destinationKind === "INTENDED" && folder ? linkedFolderLabel({ name: folder, webUrl: row.folderWebUrl }, clientsFolder) + " › Signed documents" + tail : "Ad hoc signing" + tail;
}
