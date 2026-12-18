import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";
import { filingFolderCounts } from "./filing-folder-counts";
import { filingFolderOfRow } from "./filing-folder-of-row";

const STUCK = ["REVIEW_REQUIRED", "FAILED_PERMANENT"];

// The "Save to" line of an envelope: what really happened to its signed copies (from the filing rows), or what will, while it is not completed.
export function saveToText(input: { completed: boolean; filesPending: boolean; rows: EnvelopeFilingRow[]; companyName: string | null; sharePointOn: boolean; clientsFolder?: string }): string {
  const { completed, filesPending, rows, companyName, sharePointOn, clientsFolder } = input;
  if (rows.length === 0) {
    // Completed but the files are still being made or failed: nothing is filed anywhere yet.
    if (filesPending) return sharePointOn ? "Vault, and SharePoint once the files are made" : "Vault once the files are made (SharePoint is switched off)";
    if (completed) return "Vault only (not filed in SharePoint)";
    return sharePointOn ? "Vault, and SharePoint once everyone has signed" : "Vault only (SharePoint is switched off)";
  }
  const closed = rows.filter((row) => row.closedByHand).length;
  const filed = rows.filter((row) => !row.closedByHand && row.status === "COMPLETED").length;
  const stuck = rows.filter((row) => !row.closedByHand && STUCK.includes(row.status)).length;
  const waiting = rows.length - filed - stuck - closed;
  const counts = [filed > 0 ? filed + " filed" : null, closed > 0 ? closed + " closed by hand" : null, waiting > 0 ? waiting + " waiting" : null, stuck > 0 ? stuck + " need a person" : null].filter((part) => part !== null);
  // One folder is just named; with several, each says how many are in it or meant for it.
  const folders = new Set(rows.map((row) => filingFolderOfRow(row, companyName, clientsFolder)));
  const where = folders.size === 1 ? [...folders][0]! : filingFolderCounts(rows, companyName, clientsFolder).join("; ");
  return "Vault, and SharePoint: " + counts.join(", ") + " (" + where + ")";
}
