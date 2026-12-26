import type { LineField } from "./date-line-fields";

// Between the day and the month, and between the month and the year.
const DAY_OF = /^\s+day\s+of\s+$/i;
const APART = /^(?:,\s*|\s+)$/;

// Which part of the date each field of a line has to print, by its place in the list, where one date stands in parts that lost them: "Dated this X day of X, X" is a day, a month and
// a year, and "this X day of X" a day, and a month with its year. A line where somebody chose how one of them prints is left as it is.
export function datePartPatterns(text: string, fields: readonly LineField[]): Map<number, string> {
  const parts = new Map<number, string>();
  const between = (at: number) => (fields[at + 1] ? text.slice(fields[at]!.to, fields[at + 1]!.from) : "");
  for (let at = 0; at + 1 < fields.length; at += 1) {
    const [day, month, year] = fields.slice(at, at + 3);
    if (day!.key !== month!.key || !DAY_OF.test(between(at))) continue;
    const withYear = year?.key === day!.key && APART.test(between(at + 1));
    const all = withYear ? [day!, month!, year!] : [day!, month!];
    if (!all.some((field) => field.dated)) (withYear ? ["d", "MMMM", "yyyy"] : ["d", "MMMM yyyy"]).forEach((pattern, part) => parts.set(at + part, pattern));
    at += all.length - 1;
  }
  return parts;
}
