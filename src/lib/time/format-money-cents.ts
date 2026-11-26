import { CURRENCY_PREFIX } from "./format-constants";
import { groupThousands } from "./group-thousands";
import { pad2 } from "./pad-2";

// Integer cents to "S$1,200.00". Negative amounts are "-S$12.50".
// Currencies other than SGD are prefixed with their code, e.g. "USD 12.50".
export function formatMoneyCents(cents: number, currency = "SGD"): string {
  if (!Number.isFinite(cents)) throw new RangeError("cents must be a finite number");
  const whole = Math.round(cents);
  const sign = whole < 0 ? "-" : "";
  const abs = Math.abs(whole);
  const major = groupThousands(Math.floor(abs / 100));
  const minor = pad2(abs % 100);
  const prefix = CURRENCY_PREFIX[currency] ?? `${currency} `;
  return `${sign}${prefix}${major}.${minor}`;
}
