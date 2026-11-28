// Solid tile colours (the mockup's company marks): white initials read on each, in both colour schemes. The values live in tokens.css (--co-0 to --co-9).
const PALETTE_SIZE = 10;

// Stable colour for a given id: the same company always gets the same colour.
export function companyColour(id: string): string {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  return "var(--co-" + (hash % PALETTE_SIZE) + ")";
}
