// "Kopi Lane Holdings Pte. Ltd." to "Kopi Lane Holdings", for titles and file names.
export function shortCompanyName(name: string): string {
  const trimmed = name.replace(/\s+/g, " ").trim();
  const shortened = trimmed.replace(/[ ,]+(pte\.?\s*ltd\.?|private limited|ltd\.?|limited)$/i, "").trim();
  return shortened || trimmed;
}

