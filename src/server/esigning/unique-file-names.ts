// Makes file names safe and distinct for a zip or a download list. Same length and order as the input. A name already taken
// (ignoring case) gets " (2)", " (3)"... before its extension, skipping numbers that are taken too.
export function uniqueFileNames(names: readonly string[]): string[] {
  const cleaned = names.map((name) => name.replace(/[\\/\x00-\x1f]/g, "_"));
  const taken = new Set(cleaned.map((name) => name.toLowerCase()));
  const seen = new Set<string>();
  return cleaned.map((name) => {
    if (!seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      return name;
    }
    const dot = name.lastIndexOf(".");
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : "";
    let n = 2;
    while (taken.has((stem + " (" + n + ")" + ext).toLowerCase())) n++;
    const result = stem + " (" + n + ")" + ext;
    taken.add(result.toLowerCase());
    seen.add(result.toLowerCase());
    return result;
  });
}
