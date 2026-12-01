// Compares two cell values for sorting: numbers and dates by value, text without regard to capitals, with numbers inside
// text in number order ("Unit 2" before "Unit 10", "abzon" with "Abzon"). Empty values are the caller's business (sortRows puts them last).
const COLLATOR = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export function compareValues(a: unknown, b: unknown): number {
  const x = a instanceof Date ? a.getTime() : a;
  const y = b instanceof Date ? b.getTime() : b;
  if (typeof x === "number" && typeof y === "number") return x - y;
  if (typeof x === "bigint" && typeof y === "bigint") return x < y ? -1 : x > y ? 1 : 0;
  return COLLATOR.compare(String(x), String(y));
}
