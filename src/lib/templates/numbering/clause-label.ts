import { letterLabel } from "./letter-label";
import { romanLabel } from "./roman-label";

// The number of a clause in section `section`: 1.1, then (a), (i) and (A) for lists inside it, then the same three again. depth 0 is a clause
// right under the section; n counts from 1 among its neighbours.
export function clauseLabel(section: string, depth: number, n: number): string {
  if (depth === 0) return section + "." + n;
  const kind = (depth - 1) % 3;
  return "(" + (kind === 0 ? letterLabel(n) : kind === 1 ? romanLabel(n) : letterLabel(n).toUpperCase()) + ")";
}
