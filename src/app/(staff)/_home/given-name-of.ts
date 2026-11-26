// The given name for the greeting: "Mei Ling Tan" gives "Mei Ling" (all words but the last when there are three or
// more), otherwise the first word. Empty when there is no name.
export function givenNameOf(fullName: string | undefined): string {
  const words = (fullName ?? "").trim().split(/\s+/).filter((w) => w !== "");
  if (words.length >= 3) return words.slice(0, -1).join(" ");
  return words[0] ?? "";
}
