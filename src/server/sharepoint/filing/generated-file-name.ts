import { MAX_SEGMENT_LENGTH } from "@/lib/sharepoint/sharepoint-constants";
import { safeItemName } from "@/lib/sharepoint/safe-item-name";

const ENDING = ".pdf";
// Room for the " (NN)" a name clash adds.
const CLASH_ROOM = 8;

// The name a finalised generated document gets in SharePoint: its title and .pdf, cut so the whole name with a clash suffix stays within maxLength.
export function generatedFileName(documentTitle: string, maxLength: number = MAX_SEGMENT_LENGTH): string {
  return safeItemName(documentTitle, "Document", maxLength - ENDING.length - CLASH_ROOM) + ENDING;
}
