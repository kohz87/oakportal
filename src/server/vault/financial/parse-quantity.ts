// A quantity as a decimal with up to four places ("2", "1.5", "0.2500"), normalised to four places. Null when invalid.
const QUANTITY = /^(-)?(\d{1,9})(?:\.(\d{1,4}))?$/;

export function parseQuantity(text: string): string | null {
  const match = QUANTITY.exec(text.trim());
  if (!match) return null;
  const sign = match[1] ? "-" : "";
  return sign + match[2]! + "." + (match[3] ?? "").padEnd(4, "0");
}
