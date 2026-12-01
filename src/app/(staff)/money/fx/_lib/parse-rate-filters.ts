import { dateRangeMessage } from "@/lib/validation/date-range-message";

export const RATE_SOURCE_FILTERS = ["ALL", "MANUAL", "MAS_DAILY", "MAS_MONTHLY"] as const;
export type RateSourceFilter = (typeof RATE_SOURCE_FILTERS)[number];

export type RateFilters = {
  /** Text typed in the search box: matches the currency code or the source name. */
  q: string;
  /** "all" lists every rate in the filters; "latest" lists the newest rate of each currency. */
  view: "all" | "latest";
  currency: string;
  source: RateSourceFilter;
  from: string;
  to: string;
  // Set when To is before From. Neither date is applied, and the page says why.
  rangeMessage: string | null;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

// Reads the rate filters from the URL. Values that are not valid are dropped, so a bad link shows every rate.
export function parseRateFilters(raw: Record<string, string | string[] | undefined>): RateFilters {
  const first = (key: string): string => {
    const value = raw[key];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };
  const q = first("q").trim().slice(0, 100);
  const currency = first("currency").trim().toUpperCase();
  const source = first("source");
  const fromText = first("from");
  const toText = first("to");
  const from = DAY.test(fromText) ? fromText : "";
  const to = DAY.test(toText) ? toText : "";
  const rangeMessage = dateRangeMessage(from, to);
  return {
    q,
    view: first("view") === "latest" ? "latest" : "all",
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "",
    source: (RATE_SOURCE_FILTERS as readonly string[]).includes(source) ? (source as RateSourceFilter) : "ALL",
    from: rangeMessage ? "" : from,
    to: rangeMessage ? "" : to,
    rangeMessage,
  };
}
