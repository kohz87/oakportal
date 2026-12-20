// A locale code in its canonical form (Oakcloud normalizeLocaleCode), so "en-sg" reads as "en-SG". Anything that is not
// text, is blank, or is not a valid locale gives null.
export function readLocaleCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (text === "") return null;
  try {
    const [canonical] = Intl.getCanonicalLocales(text);
    return canonical || null;
  } catch {
    return null;
  }
}
