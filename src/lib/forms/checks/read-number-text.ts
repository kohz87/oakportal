// Reads a typed number the way Oakcloud did: commas and surrounding space are ignored, and a plain decimal (".5" and "5." too) or
// an exponent form ("1e3") counts, as in the old product; hex does not. Returns null for anything else, including blank text and infinities.
const PLAIN_DECIMAL = /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

export function readNumberText(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const text = value.replace(/,/g, "").trim();
  if (!PLAIN_DECIMAL.test(text)) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}
