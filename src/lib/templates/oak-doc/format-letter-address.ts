// "Sample Building\n123 Sample Street, #01-01\nSingapore  123456": a company's registered address laid out for a letter, from its
// parts. Null when there are no parts.
export function formatLetterAddress(parts: {
  block?: string | null;
  street?: string | null;
  level?: string | null;
  unit?: string | null;
  building?: string | null;
  postalCode?: string | null;
  country?: string | null;
}): string | null {
  const clean = (value: string | null | undefined): string | null => {
    const text = (value ?? "").trim();
    return text === "" ? null : text;
  };
  const postalCode = clean(parts.postalCode);
  const country = clean(parts.country)?.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_m, space: string, letter: string) => space + letter.toUpperCase()) ?? (postalCode ? "Singapore" : null);
  const level = clean(parts.level)?.replace(/^#/, "");
  const unit = clean(parts.unit)?.replace(/^#/, "");
  const street = [clean(parts.block), clean(parts.street)].filter(Boolean).join(" ");
  const unitText = [level, unit].filter(Boolean).join("-");
  const streetLine = [street || null, unitText ? "#" + unitText : null].filter(Boolean).join(", ");
  const postalLine = [country, postalCode].filter(Boolean).join("  ");
  return [clean(parts.building), streetLine || null, postalLine || null].filter(Boolean).join("\n") || null;
}
