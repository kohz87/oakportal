// One running band (header or footer) for Chromium's header and footer templates, in line with the text (margins in millimetres). margins
// null: near the edge of the page, where it stood on documents made before 23 December 2026. font: the font of the page, when its
// template has one of its own, and css, its files: a band is a page to itself and sees none of those of the page (html-to-pdf.ts).
export function htmlBand(html: string, margins: { left: number; right: number } | null, font: { stack: string; css: string } | null = null): string {
  const place = margins ? "padding:0 " + margins.right + "mm 0 " + margins.left + "mm;box-sizing:border-box" : "padding:0 20px";
  return (font?.css ? "<style>" + font.css + "</style>" : "") + '<div style="width:100%;font-size:9px;' + place + ";color:#333" + (font ? ";font-family:" + font.stack : "") + '">' + html + "</div>";
}
