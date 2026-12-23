import type { PageMargins } from "@/lib/templates/template-page-css";
import { MARGIN_SIDES } from "./margin-sides";

// The margins of its own as a printed page carries them, after its other styles: a property no browser reads. The printer and the Word file look for it (margins-in-page.ts). Nothing for
// a page without its own, which stays as it always was.
export function ownMarginsCss(margins: PageMargins | null): string {
  return margins ? "main{--oak-margins:" + MARGIN_SIDES.map((side) => margins[side]).join(" ") + "}" : "";
}
