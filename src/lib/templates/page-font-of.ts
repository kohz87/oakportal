import type { PageFont } from "./template-page-css";

// The font a printable page was made with, read from its own styles. Text that only talks about the font changes nothing.
export function pageFontOf(html: string): PageFont {
  const beforeStylesEnd = html.slice(0, html.indexOf("</style>") + 1);
  return /<style>[^<]*\bGelasio\b/.test(beforeStylesEnd) ? "gelasio" : "georgia";
}
