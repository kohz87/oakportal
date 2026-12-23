// Whether the printed inside of a paragraph shows nothing: no words, picture, line break or tab. Underlined spaces are something: a line to sign on.
export function isEmptyInside(html: string): boolean {
  if (/<(?:br|img)\b|--oak-look:tab/.test(html)) return false;
  const isLined = [...html.matchAll(/<u>([\s\S]*?)<\/u>/g)].some(([, inner]) => inner!.replace(/<[^>]*>/g, "") !== "");
  return !isLined && html.replace(/<[^>]*>|&nbsp;/g, "").trim() === "";
}
