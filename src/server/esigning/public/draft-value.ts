// What a save stores in a text, date or checkbox box. A posted answer replaces the stored one; a box the post leaves out
// keeps its stored value. A checkbox is "on" or "".
export function draftValue(type: string, posted: string | undefined, stored: string | null): string | null {
  if (posted === undefined) return stored;
  return type === "CHECKBOX" ? (posted === "on" ? "on" : "") : posted;
}
