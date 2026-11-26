const IGNORED_WORDS = new Set(["Pte.", "Pte", "Ltd.", "Ltd", "Sdn.", "Bhd."]);

// First letters of the first two meaningful words: "Mei Ling Tan" -> "ML".
export function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => word !== "" && !IGNORED_WORDS.has(word));
  const letters = words.slice(0, 2).map((word) => word.charAt(0).toUpperCase());
  return letters.join("") || "?";
}
