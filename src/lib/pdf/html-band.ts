// One running band (header or footer) for Chromium's header and footer templates.
export function htmlBand(html: string): string {
  return '<div style="width:100%;font-size:9px;padding:0 20px;color:#333">' + html + "</div>";
}
