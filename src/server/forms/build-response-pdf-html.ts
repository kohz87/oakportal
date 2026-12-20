import { escapeHtml } from "@/lib/templates/escape-html";
import { PDF_STYLE } from "./pdf/pdf-style";
import { renderPdfField } from "./pdf/render-pdf-field";
import { renderPdfInfoBlock } from "./pdf/render-pdf-info-block";
import { renderPdfRepeat } from "./pdf/render-pdf-repeat";
import type { ResponsePdfItem } from "./pdf/pdf-types";

export interface ResponsePdfInput {
  title: string;
  description: string | null;
  reference: string;
  /** The submitted time as text (Singapore time, day first). */
  submittedText: string;
  respondent: string;
  company: string | null;
  /** The workspace logo as an image data URI, or null (hidden, missing or not an image). */
  logoDataUri: string | null;
  items: readonly ResponsePdfItem[];
}

// Only an image carried inline is printed as the logo; anything else is left out.
const LOGO = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/;

// The printable page of one response: logo, form title, when and who, the description, then the questions in form order on a 12-column grid
// by their widths. Every value is escaped; ID numbers arrive already masked.
export function buildResponsePdfHtml(input: ResponsePdfInput): string {
  const logo = input.logoDataUri !== null && LOGO.test(input.logoDataUri) ? `<img class="logo" src="${escapeHtml(input.logoDataUri)}" alt="">` : "";
  const meta = ["Submitted " + input.submittedText + " (Singapore time)", "Reference " + input.reference, input.respondent, input.company ?? ""]
    .filter((part) => part !== "")
    .map(escapeHtml)
    .join(" · ");
  const description = input.description && input.description.trim() !== "" ? `<p class="description">${escapeHtml(input.description)}</p>` : "";
  const body = input.items
    .map((item) => (item.kind === "field" ? renderPdfField(item.field) : item.kind === "info" ? renderPdfInfoBlock(item.block) : renderPdfRepeat(item.repeat)))
    .join("");
  const content = body === "" ? `<p>No answers were given.</p>` : `<div class="grid">${body}</div>`;
  return (
    `<!doctype html><html><head><meta charset="utf-8"><style>${PDF_STYLE}</style></head><body>` +
    `<div class="masthead">${logo}<h1>${escapeHtml(input.title)}</h1><div class="meta">${meta}</div></div>${description}${content}</body></html>`
  );
}
