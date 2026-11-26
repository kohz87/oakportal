// Trims text and cuts it to at most max characters (code points, so emoji are not split).
export function clipText(value: string, max: number): string {
  const trimmed = value.trim();
  const chars = Array.from(trimmed);
  return chars.length <= max ? trimmed : chars.slice(0, max - 1).join("") + "…";
}
