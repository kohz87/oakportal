import { countNoun } from "@/lib/labels/count-noun";
// Why a document cannot be split, in words for the dialog, or null when it can.
export function splitBlockedReason(
  documentType: string,
  pageCount: number | null,
  pipelineStatus: string,
  splitCount: number,
): string | null {
  if (documentType !== "PDF") return "Only PDF documents can be split.";
  if (pipelineStatus === "SPLIT_DONE") {
    return "This document was split into " + countNoun(splitCount, "document") + ". Open them from the Linked tab.";
  }
  if ((pageCount ?? 0) < 2) return "This PDF has only one page, so there is nothing to split.";
  return null;
}
