// A page break's own heading, or null when it has none. "Page break" and "Next page" are the builder's element names, not headings.
export function sectionLabel(label: string | null | undefined): string | null {
  const text = (label ?? "").trim();
  if (!text || /^(page break|next page)$/i.test(text)) return null;
  return text;
}
