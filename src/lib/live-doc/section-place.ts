// Where a section that is switched on goes among the sections of the text: before the first one that comes later in the document's own order.
export function sectionPlace(inText: readonly string[], order: readonly string[], id: string): number {
  const later = new Set(order.slice(order.indexOf(id) + 1));
  const at = inText.findIndex((one) => later.has(one));
  return at < 0 ? inText.length : at;
}
