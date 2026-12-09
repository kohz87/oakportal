import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";

const STUCK = ["REVIEW_REQUIRED", "FAILED_PERMANENT"];

// The "Save to" line of an envelope: what really happened to its signed copies (from the filing rows), or what will, while it is not completed.
export function saveToText(input: { completed: boolean; rows: EnvelopeFilingRow[]; companyName: string | null; sharePointOn: boolean }): string {
  const { completed, rows, companyName, sharePointOn } = input;
  const folderText = (row: EnvelopeFilingRow): string => {
    // The year is the last part of the path, shown only when it is a year (the filings brought over from Oakcloud keep their own paths).
    const year = row.relativePath?.split("/").pop() ?? "";
    const tail = /^\d{4}$/.test(year) ? " › " + year : "";
    const folder = row.folderName ?? companyName;
    return row.destinationKind === "INTENDED" && folder ? "Clients › " + folder + " › Signed documents" + tail : "Ad hoc signing" + tail;
  };
  if (rows.length === 0) {
    if (completed) return "Vault only (not filed in SharePoint)";
    return sharePointOn ? "Vault, and SharePoint once everyone has signed" : "Vault only (SharePoint is switched off)";
  }
  const closed = rows.filter((row) => row.closedByHand).length;
  const filed = rows.filter((row) => !row.closedByHand && row.status === "COMPLETED").length;
  const stuck = rows.filter((row) => !row.closedByHand && STUCK.includes(row.status)).length;
  const waiting = rows.length - filed - stuck - closed;
  const counts = [filed > 0 ? filed + " filed" : null, closed > 0 ? closed + " closed by hand" : null, waiting > 0 ? waiting + " waiting" : null, stuck > 0 ? stuck + " need a person" : null].filter((part) => part !== null);
  return "Vault, and SharePoint: " + counts.join(", ") + " (" + folderText(rows[0]!) + ")";
}
