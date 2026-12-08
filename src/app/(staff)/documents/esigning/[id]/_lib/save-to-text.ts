import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";

const STUCK = ["REVIEW_REQUIRED", "FAILED_PERMANENT"];

// The "Save to" line of an envelope: what really happened to its signed copies (from the filing rows), or what will, while it is not completed.
export function saveToText(input: { completed: boolean; rows: EnvelopeFilingRow[]; companyName: string | null; sharePointOn: boolean }): string {
  const { completed, rows, companyName, sharePointOn } = input;
  const folderText = (row: EnvelopeFilingRow): string => {
    const year = row.relativePath?.split("/").pop() ?? "";
    const tail = year ? " › " + year : "";
    return row.destinationKind === "INTENDED" && companyName ? "Clients › " + companyName + " › Signed documents" + tail : "Ad hoc signing" + tail;
  };
  if (rows.length === 0) {
    if (completed) return "Vault only (not filed in SharePoint)";
    return sharePointOn ? "Vault, and SharePoint once everyone has signed" : "Vault only (SharePoint is switched off)";
  }
  const filed = rows.filter((row) => row.status === "COMPLETED").length;
  const stuck = rows.filter((row) => STUCK.includes(row.status)).length;
  const waiting = rows.length - filed - stuck;
  const counts = [filed > 0 ? filed + " filed" : null, waiting > 0 ? waiting + " waiting" : null, stuck > 0 ? stuck + " need a person" : null].filter((part) => part !== null);
  return "Vault, and SharePoint: " + counts.join(", ") + " (" + folderText(rows[0]!) + ")";
}
