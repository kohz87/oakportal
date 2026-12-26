import type { LineField } from "./date-line-fields";

// Between the day and the month, and between the month and the year.
const DAY_OF = /^\s+day\s+of\s+$/i;
const APART = /^(?:\s*,\s*|\s+)$/;
// Something else than words between a month and the same date once more: whether that is its year cannot be told.
const UNSURE = /^[^\p{L}\p{N}]*$/u;

// Which part of the date each field of a line has to print, by its place in the list, where one date stands in parts that lost them: "Dated this X day of X, X" is a day, a month and
// a year, and "this X day of X" a day, and a month with its year. All of them or none: a line where somebody chose how one of them prints is left as it is, but for a month alone
// ("December") between two whole dates, which a converter left when the day and the year stood in capitals (DD, YYYY).
export function datePartPatterns(text: string, fields: readonly LineField[]): Map<number, string> {
  const parts = new Map<number, string>();
  const between = (at: number) => (fields[at + 1] ? text.slice(fields[at]!.to, fields[at + 1]!.from) : "");
  for (let at = 0; at + 1 < fields.length; at += 1) {
    const [day, month, year] = fields.slice(at, at + 3);
    if (day!.key !== month!.key || !DAY_OF.test(between(at))) continue;
    const again = year?.key === day!.key;
    const withYear = again && APART.test(between(at + 1));
    const all = withYear ? [day!, month!, year!] : [day!, month!];
    const kept = all.filter(({ date }) => date !== null);
    const lost = kept.length === 0 || (withYear && kept.length === 1 && month!.date === "MMMM");
    if (lost && (withYear || !again || !UNSURE.test(between(at + 1)))) (withYear ? ["d", "MMMM", "yyyy"] : ["d", "MMMM yyyy"]).forEach((pattern, part) => parts.set(at + part, pattern));
    at += all.length - 1;
  }
  return parts;
}
