import { decimalToCents } from "../transform/cents";
import type { FieldRule } from "../engine/types";

// Money: a Decimal amount column in Oakcloud becomes an integer cents column in Oakportal.
export function centsRule(from: string, to: string): FieldRule {
  return { from, to, transform: (value) => decimalToCents(value) };
}
