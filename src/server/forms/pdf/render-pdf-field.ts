import { escapeHtml } from "@/lib/templates/escape-html";
import { pdfColSpan } from "./pdf-col-span";
import type { PdfField } from "./pdf-types";

// One question: its label, then the value in a box. A drawn signature is an image; files are their names; nothing answered is a dash. A note stands in small print under it.
export function renderPdfField(field: PdfField): string {
  const span = pdfColSpan(field.width);
  const placement = field.breakBefore ? "1 / span " + span : "span " + span;
  let value: string;
  if (field.signatureSrc !== null) {
    value = `<div class="value"><img class="signature" src="${escapeHtml(field.signatureSrc)}" alt="Signature"></div>`;
  } else if (field.files.length > 0) {
    value = `<div class="value">${field.files.map((name) => `<div class="file-name">${escapeHtml(name)}</div>`).join("")}</div>`;
  } else if (field.text !== "") {
    value = `<div class="value">${escapeHtml(field.text)}</div>`;
  } else {
    value = `<div class="value empty">—</div>`;
  }
  const note = field.note ? `<div class="note">${escapeHtml(field.note)}</div>` : "";
  return `<div class="field" style="grid-column: ${placement}"><div class="label">${escapeHtml(field.label)}</div>${value}${note}</div>`;
}
