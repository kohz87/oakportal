import { SHEET_GAP } from "@/lib/templates/sheets/sum-sheets";
import type { DrawnSheet } from "@/lib/templates/sheets/sheet-types";

// How far from the edge of the paper Chrome prints a running band, whatever the page (measured).
const EDGE = 20;

// What each sheet has on it, so that nothing is drawn again while somebody types.
const drawn = new WeakMap<Element, string>();

// Draws the sheets behind the text: one box for each page with the letterhead's bands where the PDF has them (band). named: a phone says between two of them which page starts.
export function drawSheets(layer: HTMLElement, sheets: readonly DrawnSheet[], { header, footer, named }: { header: string; footer: string; named: boolean }): void {
  while (layer.children.length > sheets.length) layer.lastElementChild!.remove();
  while (layer.children.length < sheets.length) {
    const sheet = document.createElement("div");
    sheet.className = "oak-sheet";
    layer.append(sheet);
  }
  sheets.forEach(({ top, height }, index) => {
    const sheet = layer.children[index] as HTMLElement;
    sheet.style.top = top + "px";
    sheet.style.height = height + "px";
    const show = (isShown: boolean) => "display:" + (isShown ? "block" : "none") + ";position:absolute;left:0;right:0;";
    const place = (html: string, side: string) => (html === "" ? "" : '<div class="band" style="all:initial;' + show(!named) + side + ":" + EDGE + 'px;font-family:sans-serif">' + html + "</div>");
    const name = index === 0 ? "" : '<div class="name" style="' + show(named) + "top:-" + SHEET_GAP + "px;font:12px/" + SHEET_GAP + 'px var(--font-geist),Geist,sans-serif;color:var(--muted);text-align:center">Page ' + (index + 1) + " of " + sheets.length + "</div>";
    // Printed from the browser, a phone's sheets too have the letterhead and no names.
    const wanted = place(header, "top") + place(footer, "bottom") + name + "<style>@media print{.band{display:block!important}.name{display:none!important}}</style>";
    if (drawn.get(sheet) === wanted) return;
    drawn.set(sheet, wanted);
    // A root of its own: the letterhead has the styles it prints with and none of the app's.
    (sheet.shadowRoot ?? sheet.attachShadow({ mode: "open" })).innerHTML = wanted;
  });
}
