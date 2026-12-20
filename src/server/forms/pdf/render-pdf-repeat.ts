import { escapeHtml } from "@/lib/templates/escape-html";
import { renderPdfField } from "./render-pdf-field";
import type { PdfRepeat } from "./pdf-types";

// A repeating section: its title and hint, then one card per entry with the entry's questions laid out by width.
export function renderPdfRepeat(repeat: PdfRepeat): string {
  const cards = repeat.entries
    .map(
      (entry) =>
        `<div class="repeat-card"><div class="repeat-card-title">${escapeHtml(entry.title)}</div><div class="grid">${entry.fields
          .map((field) => renderPdfField(field))
          .join("")}</div></div>`,
    )
    .join("");
  const hint = repeat.hint ? `<p class="repeat-hint">${escapeHtml(repeat.hint)}</p>` : "";
  return `<section class="repeat"><h3>${escapeHtml(repeat.title)}</h3>${hint}${cards}</section>`;
}
