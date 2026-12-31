// A country's name in lower case, without accents and punctuation, so that two ways to write it compare as equal.
export function plainCountryText(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
