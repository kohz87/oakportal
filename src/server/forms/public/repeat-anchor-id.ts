// The id of a repeating section (or one of its entries) on the public page, for the link after an add or remove. It is the same
// id the page gives the element (publicFieldId in the page's own folder), so the copy here must keep the same rule.
export function repeatAnchorId(startKey: string, entry?: number): string {
  return "pf-" + ("rep-" + startKey).replace(/[^A-Za-z0-9_-]/g, "-") + (entry === undefined ? "" : "-" + entry);
}
