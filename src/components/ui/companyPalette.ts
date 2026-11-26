// Fixed palette of [background, text] pairs from the theme tokens, so both colour schemes work.
const PALETTE: ReadonlyArray<readonly [string, string]> = [
  ["var(--greenBg)", "var(--green)"],
  ["var(--blueBg)", "var(--blue)"],
  ["var(--amberBg)", "var(--amber)"],
  ["var(--redBg)", "var(--red)"],
  ["var(--violetBg)", "var(--violet)"],
  ["var(--greyBg)", "var(--grey)"],
];

// Stable colour for a given id: the same company always gets the same colour.
export function companyColours(id: string): { background: string; color: string } {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  const [background, color] = PALETTE[hash % PALETTE.length] ?? ["var(--greyBg)", "var(--grey)"];
  return { background, color };
}
