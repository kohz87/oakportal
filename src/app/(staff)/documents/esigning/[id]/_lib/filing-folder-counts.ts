import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";
import { filingFolderOfRow } from "./filing-folder-of-row";

// How many signed copies each folder holds or is meant for. Only a filed copy is "in" a folder; one still waiting,
// failed or closed by hand is only "for" it.
export function filingFolderCounts(rows: EnvelopeFilingRow[], companyName: string | null, clientsFolder?: string): string[] {
  const folders = new Map<string, { filed: number; other: number }>();
  for (const row of rows) {
    const folder = filingFolderOfRow(row, companyName, clientsFolder);
    const count = folders.get(folder) ?? { filed: 0, other: 0 };
    if (row.status === "COMPLETED" && !row.closedByHand) count.filed += 1;
    else count.other += 1;
    folders.set(folder, count);
  }
  return [...folders].flatMap(([folder, { filed, other }]) => [...(filed > 0 ? [filed + " in " + folder] : []), ...(other > 0 ? [other + " for " + folder] : [])]);
}
