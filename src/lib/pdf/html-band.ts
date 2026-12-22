// One running band (header or footer) for Chromium's header and footer templates, in line with the text (margins in millimetres).
export function htmlBand(html: string, margins: { left: number; right: number }): string {
  return '<div style="width:100%;font-size:9px;padding:0 ' + margins.right + "mm 0 " + margins.left + 'mm;box-sizing:border-box;color:#333">' + html + "</div>";
}
