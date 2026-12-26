/** The one name there is, or how many of what: "3 companies". Nothing for none. */
export function oneOrCount(names: readonly string[], many: string): string {
  return names.length > 1 ? names.length + " " + many : (names[0] ?? "");
}
