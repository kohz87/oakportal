import type { ExtraDocumentSeed } from "./extra-document-data";

// Plain HTML for one made-up document: the heading on every page, then that page's lines.
export function buildExtraDocumentHtml(doc: ExtraDocumentSeed, companyName: string): string {
  const sections = doc.pages
    .map((lines, index) => {
      const body = lines.map((line) => "<p>" + line + "</p>").join("");
      const brk = index > 0 ? ' style="page-break-before:always"' : "";
      return "<section" + brk + "><h2>" + doc.heading + "</h2><h3>" + companyName + "</h3>" + body + "<p>Page " + (index + 1) + " of " + doc.pages.length + "</p></section>";
    })
    .join("");
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:12pt;line-height:1.5}h2{font-size:16pt}h3{font-size:12pt;color:#555}</style></head><body>' + sections + "</body></html>";
}
