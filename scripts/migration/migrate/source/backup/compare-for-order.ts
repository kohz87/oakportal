// Ascending order with nulls last. Strings compare by UTF-16 code unit. Postgres orders text by the database collation, which can
// differ for ids with "_" or mixed case; the engine claims unique values and resolves duplicates in read order, so that
// difference is a real risk, checked by the parity tests and reported (see the tests for ids with underscores).
export function compareForOrder(a: unknown, b: unknown): number {
  const aNull = a === null || a === undefined;
  const bNull = b === null || b === undefined;
  if (aNull || bNull) return aNull === bNull ? 0 : aNull ? 1 : -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  const x = String(a);
  const y = String(b);
  return x < y ? -1 : x > y ? 1 : 0;
}
