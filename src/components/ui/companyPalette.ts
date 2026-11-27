// Solid tile colours (the mockup's company marks): white initials read on each, in both colour schemes.
const PALETTE: readonly string[] = [
  "#4338CA",
  "#B45309",
  "#0E7490",
  "#0F766E",
  "#BE185D",
  "#A16207",
  "#1D4ED8",
  "#C2410C",
  "#15803D",
  "#7C3AED",
];

// Stable colour for a given id: the same company always gets the same colour.
export function companyColour(id: string): string {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length] ?? "#52525B";
}
