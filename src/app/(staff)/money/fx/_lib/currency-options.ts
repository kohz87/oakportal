import type { SelectOption } from "@/components/ui";

// The currencies a manual rate can be entered for: the ones MAS publishes plus a few other common ones. SGD is the home currency, so it is not offered.
const CURRENCIES: readonly (readonly [string, string])[] = [
  ["AED", "UAE dirham"], ["AUD", "Australian dollar"], ["BDT", "Bangladeshi taka"], ["BND", "Brunei dollar"], ["CAD", "Canadian dollar"],
  ["CHF", "Swiss franc"], ["CNY", "Chinese yuan"], ["EUR", "Euro"], ["GBP", "British pound"], ["HKD", "Hong Kong dollar"],
  ["IDR", "Indonesian rupiah"], ["INR", "Indian rupee"], ["JPY", "Japanese yen"], ["KRW", "South Korean won"], ["LKR", "Sri Lankan rupee"],
  ["MMK", "Myanmar kyat"], ["MYR", "Malaysian ringgit"], ["NZD", "New Zealand dollar"], ["PHP", "Philippine peso"], ["PKR", "Pakistani rupee"],
  ["QAR", "Qatari riyal"], ["SAR", "Saudi riyal"], ["THB", "Thai baht"], ["TWD", "New Taiwan dollar"], ["USD", "US dollar"], ["VND", "Vietnamese dong"],
];

/** The value of the list's last choice, which lets a three-letter code be typed for a currency that is not listed. */
export const OTHER_CURRENCY = "OTHER";

export const CURRENCY_OPTIONS: readonly SelectOption[] = CURRENCIES.map(([code, name]) => ({ value: code, label: code + " · " + name }));
