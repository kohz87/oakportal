const SHOWN = 3;

// Names in a sentence: each once, up to three, then "and N more".
export function namesInShort(names: readonly string[]): string {
  const each = [...new Set(names)];
  const more = each.length - SHOWN;
  if (more > 0) return each.slice(0, SHOWN).join(", ") + " and " + more + " more";
  return each.length < 2 ? (each[0] ?? "") : each.slice(0, -1).join(", ") + " and " + each.at(-1);
}
