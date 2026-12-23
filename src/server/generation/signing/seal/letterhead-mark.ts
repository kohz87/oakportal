import type { loadLetterhead } from "../../load-letterhead";
import { readPageMargins } from "../../read-page-margins";
import { sealPart } from "./seal-part";

// Stands for the letterhead a page is printed with: its text, images and margins, or that there is none. An image is stored once and never changed, so its id is enough.
export function letterheadMark(letterhead: Awaited<ReturnType<typeof loadLetterhead>>): string {
  const content = letterhead && [letterhead.headerHtml, letterhead.footerHtml, letterhead.headerImageFileId ?? letterhead.logoFileId, letterhead.footerImageFileId, readPageMargins(letterhead.pageMargins)];
  return sealPart("letterhead", "", content).letterhead!.mark!;
}
