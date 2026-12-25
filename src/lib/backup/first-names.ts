const NAMES_SHOWN = 5;

// The first few file names for a sentence: "a.pdf, b.pdf and 3 more".
export function firstNames(names: readonly string[]): string {
  const more = names.length > NAMES_SHOWN ? " and " + (names.length - NAMES_SHOWN) + " more" : "";
  return names.slice(0, NAMES_SHOWN).map((name) => name || "a file without a name").join(", ") + more;
}
