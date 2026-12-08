import { MAX_SEGMENT_LENGTH } from "@/lib/sharepoint/sharepoint-constants";
import { safeItemName } from "@/lib/sharepoint/safe-item-name";

const ENDING = " (signed).pdf";
// Room for the " (NN)" a name clash adds.
const CLASH_ROOM = 8;

// The name the signed copy gets in SharePoint: the document's title, "(signed)", .pdf. A long title is cut so that the whole name, with a
// clash suffix, stays within maxLength (the limit for one name, or less when the folder's path is long).
export function signedFileName(documentTitle: string, maxLength: number = MAX_SEGMENT_LENGTH): string {
  return safeItemName(documentTitle, "Signed document", maxLength - ENDING.length - CLASH_ROOM) + ENDING;
}
