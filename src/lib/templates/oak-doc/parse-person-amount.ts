const AMOUNT = /^(?:S\$|SGD|\$)?\s*(\d{1,3}(?:[, ]\d{3})+|\d+)?(\.\d+)?$/i;

// A typed amount as a number, or null when it is not one. The whole text must be an amount: an optional S$, $ or SGD, digits (with commas
// or spaces between thousands) and at most one decimal point. Negatives and anything else ("2 x 500", "12/3", "5 million", "1e6") are refused.
export function parsePersonAmount(value: string): number | null {
  const match = AMOUNT.exec(value.trim());
  if (!match || (match[1] === undefined && match[2] === undefined)) return null;
  const amount = Number((match[1] ?? "0").replace(/[, ]/g, "") + (match[2] ?? ""));
  return Number.isFinite(amount) ? amount : null;
}
