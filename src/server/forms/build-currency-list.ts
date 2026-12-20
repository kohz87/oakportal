// Codes used when the runtime cannot list every currency. Enough for the forms people fill in here.
const FALLBACK_CODES = ["SGD", "MYR", "USD", "EUR", "GBP", "JPY", "CNY", "HKD", "AUD"];

// The built-in currencies list: each ISO code with its English name, as "SGD - Singapore Dollar". Value is the code.
export function buildCurrencyList(): { value: string; label: string }[] {
  const supported = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("currency") : FALLBACK_CODES;
  const names = new Intl.DisplayNames(["en"], { type: "currency" });
  return supported.map((code) => ({ value: code, label: code + " - " + (names.of(code) ?? code) }));
}
