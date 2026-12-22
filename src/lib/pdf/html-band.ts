// One running band (header or footer) for Chromium's header and footer templates, in line with the text (margins in millimetres). margins
// null: near the edge of the page, where it stood on documents made before 23 December 2026.
export function htmlBand(html: string, margins: { left: number; right: number } | null): string {
  const place = margins ? "padding:0 " + margins.right + "mm 0 " + margins.left + "mm;box-sizing:border-box" : "padding:0 20px";
  return '<div style="width:100%;font-size:9px;' + place + ';color:#333">' + html + "</div>";
}
