// "2,200.50" or "2200" (dollars) to whole cents. Returns null when the text is not a positive or zero amount.
export function parseAmountCents(text: string): number | null {
  const cleaned = text.replace(/[S$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
