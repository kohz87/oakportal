import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { ownMarginsOf } from "./own-margins-of";

// The top-node attributes of a text made from a template or live document: the font and spacing of the whole text and the page margins it has of its own. Empty when it has neither, so
// such a text is stored as it always was.
export function pageAttrs(doc: unknown): { attrs?: { page?: PageLetter; margins?: PageMargins } } {
  const page = pageLetterOf(doc);
  const margins = ownMarginsOf(doc);
  return page || margins ? { attrs: { ...(page ? { page } : {}), ...(margins ? { margins } : {}) } } : {};
}
