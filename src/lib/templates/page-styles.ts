import { cellPageCss } from "./block-look/cell-page-css";
import { listPageCss } from "./block-look/list-page-css";
import { ownMarginsCss } from "./margins/own-margins-css";
import { tabPageCss } from "./tabs/tab-page-css";
import { templatePageCss, type PageFont, type PageMargins } from "./template-page-css";

// All the styles a printed page has for this body, in the order margins-in-page.ts and page-font-of.ts read them back.
export function pageStyles(bodyHtml: string, font: PageFont, margins: PageMargins | null): string {
  return templatePageCss(font) + listPageCss(bodyHtml) + cellPageCss(bodyHtml) + tabPageCss(bodyHtml) + ownMarginsCss(margins);
}
