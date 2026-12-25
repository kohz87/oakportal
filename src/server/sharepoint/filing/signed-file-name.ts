import { MAX_SEGMENT_LENGTH } from "@/lib/sharepoint/sharepoint-constants";
import { safeItemName } from "@/lib/sharepoint/safe-item-name";
import { READING_MARK } from "@/server/esigning/plain-document-title";

const SIGNED_MARK = " (signed)";
// Room for the " (NN)" a name clash adds.
const CLASH_ROOM = 8;

// The name the signed copy gets in SharePoint: the document's title, "(signed)", .pdf. A title that says the document was
// sent for reading keeps saying so instead. A long title is cut so that the whole name, with a
// clash suffix, stays within maxLength (the limit for one name, or less when the folder's path is long).
export function signedFileName(documentTitle: string, maxLength: number = MAX_SEGMENT_LENGTH): string {
  const isRead = documentTitle.endsWith(READING_MARK);
  const ending = (isRead ? READING_MARK : SIGNED_MARK) + ".pdf";
  const title = isRead ? documentTitle.slice(0, -READING_MARK.length) : documentTitle;
  return safeItemName(title, isRead ? "Document" : "Signed document", maxLength - ending.length - CLASH_ROOM) + ending;
}
