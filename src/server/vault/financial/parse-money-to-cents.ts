// Money typed or read from a document, as integer cents. Accepts "1,234.5", "1234.50", "-12", "S$1,200.00" and "SGD 12".
// Returns null when the text is not an amount with at most two decimal places, or has more than 12 whole digits (the
// largest value a BIGINT column can hold is far above that, so a typo never reaches the database). No floating point is used.
export const MAX_MONEY_DIGITS = 12;
const MONEY = /^(-)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2})?)?$/;

export function parseMoneyToCents(text: string): bigint | null {
  const cleaned = text.trim().replace(/^(?:S\$|\$|SGD\s*|[A-Z]{3}\s+)/i, "").trim();
  const match = MONEY.exec(cleaned);
  if (!match) return null;
  const wholeText = match[2]!.replace(/,/g, "");
  if (wholeText.replace(/^0+(?=\d)/, "").length > MAX_MONEY_DIGITS) return null;
  const whole = BigInt(wholeText);
  const fraction = BigInt((match[3] ?? "").padEnd(2, "0"));
  const cents = whole * BigInt(100) + fraction;
  return match[1] ? -cents : cents;
}
