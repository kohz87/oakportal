import { parseScaled } from "./parse-scaled";
import { formatScaled } from "./format-scaled";

// Sums entry numbers using exact 1e-6 fixed-point BigInt arithmetic and checks an optional target.
export function sumEntryTotal(
  values: readonly unknown[],
  target: number | null,
): { total: string; matches: boolean | null } {
  let sum = 0n;
  for (const value of values) {
    const parsed = parseScaled(value);
    if (parsed !== null) sum += parsed;
  }

  const total = formatScaled(sum);
  if (target === null) return { total, matches: null };

  const scaledTarget = parseScaled(target);
  return { total, matches: scaledTarget !== null && sum === scaledTarget };
}
