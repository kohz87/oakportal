// Whether the printed inside of a paragraph shows nothing: no words, picture, line break or tab.
export function isEmptyInside(html: string): boolean {
  return !/<(?:br|img)\b|--oak-look:tab/.test(html) && html.replace(/<[^>]*>|&nbsp;/g, "").trim() === "";
}
