// The text cut to the column length, or null when it is empty. A NUL character is removed first: Postgres refuses it in text, and one such
// value would otherwise stop the sync at the same page on every run.
export function clipText(value: string | null | undefined, max: number): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replaceAll("\u0000", "");
  if (clean === "") return null;
  return clean.length > max ? clean.slice(0, max) : clean;
}
