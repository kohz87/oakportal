// What a name is compared by: its words in one order, and its letters run together. Two names are the same when they share one of the two: capitals, spaces, accents, punctuation and the order of the words don't count ("TAN, Mei Ling" is
// "Mei Ling Tan", "Tan Mei-Ling" is "Tan Meiling"). Nothing for a name without a letter or a digit.
export function nameKeys(name: string | null | undefined): string[] {
  const words = (name ?? "")
    .normalize("NFKD")
    .replace(/[\u{300}-\u{36f}'’`.]/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((word) => word !== "");
  return words.length === 0 ? [] : [...new Set([words.join(""), [...words].sort().join(" ")])];
}
