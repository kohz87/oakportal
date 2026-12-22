// Names as a sentence lists them: "ZZ Tan", "ZZ Tan and ZZ Lim", "ZZ Tan, ZZ Lim and ZZ Ong".
export function joinNames(names: readonly string[]): string {
  return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names.at(-1)!;
}
