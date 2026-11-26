// Lowercase words with no accents or punctuation, used for matching names.
export function canonicalText(value: string): string {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
}
