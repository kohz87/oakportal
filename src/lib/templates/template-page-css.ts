// Print styles for a template page. Page size and margins are set by the PDF renderer.
export const DEFAULT_MARGINS = { top: 25, right: 20, bottom: 25, left: 20 } as const;

export type PageMargins = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

// The font a document is printed in. Gelasio is bundled (embed-page-font.ts) and has the widths of Georgia, which the Word file names. Its figures
// are set level (lining), so dates and postal codes do not go up and down.
// Documents made before it was bundled keep "georgia", whatever this computer puts in its place.
export type PageFont = "georgia" | "gelasio";

export function templatePageCss(font: PageFont): string {
  return [
    "body{margin:0;font:11pt/1.5 " + (font === "gelasio" ? "Gelasio," : "") + 'Georgia,"Times New Roman",serif;color:#1a1a1a' + (font === "gelasio" ? ";font-variant-numeric:lining-nums" : "") + "}",
    "h1{font-size:16pt;margin:0 0 8pt}h2{font-size:13pt;margin:12pt 0 6pt}h3{font-size:12pt;margin:10pt 0 4pt}",
    "p{margin:0 0 8pt}",
    // The words that lead to a signature block ("I, …, agree to these resolutions.") go to the next page with it. Older documents keep their pages.
    ...(font === "gelasio" ? ['p:has(+div[style*="break-inside:avoid"]){break-after:avoid}'] : []),
    "ul,ol{margin:0 0 8pt;padding-left:22pt}",
    "blockquote{margin:0 0 8pt 16pt;color:#444}",
    "pre{white-space:pre-wrap;font-family:monospace}",
    "table.tpl-table{width:100%;border-collapse:collapse;margin:0 0 8pt}",
    "table.tpl-table td,table.tpl-table th{border:1px solid #999;padding:4pt 6pt;vertical-align:top}",
    ".tpl-missing{background:#fde68a;color:#7c2d12;border-radius:3px;padding:0 2px}",
  ].join("");
}
