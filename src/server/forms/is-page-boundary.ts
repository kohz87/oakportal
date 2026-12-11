// A page break that starts a page. A repeat-group start or end is also a PAGE_BREAK row, but it is a marker, not a page.
export function isPageBoundary(field: { type: string; inputType?: string | null }): boolean {
  return field.type === "PAGE_BREAK" && !(field.inputType ?? "").startsWith("repeat_");
}
