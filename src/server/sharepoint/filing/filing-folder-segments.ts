import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import { SIGNED_FOLDER_NAME } from "@/lib/sharepoint/sharepoint-constants";
import { FilingNeedsReview } from "./filing-needs-review";

// The folders below the company's folder that a filing goes into. A signed copy: "Signed documents" › the year (the last part of the path kept when it
// was queued). A generated document: the whole path kept when it was queued (the template's route, or "Generated documents" › the year).
export function filingFolderSegments(row: EsigningSharePointFiling): string[] {
  if (row.generatedDocumentId) {
    const path = (row.intendedRelativePath ?? "").split("/").filter((part) => part !== "");
    if (path.length === 0) throw new FilingNeedsReview("The folder of this filing is not valid.");
    return path;
  }
  const year = row.intendedRelativePath?.split("/").pop() ?? "";
  if (!/^\d{4}$/.test(year)) throw new FilingNeedsReview("The folder year of this filing is not valid.");
  return [SIGNED_FOLDER_NAME, year];
}
