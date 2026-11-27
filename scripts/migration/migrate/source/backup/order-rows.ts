import { compareForOrder } from "./compare-for-order";

// Sorts rows in place by the given keys, in order.
export function orderRows(rows: Record<string, unknown>[], keys: string[]): void {
  if (keys.length === 0) return;
  rows.sort((a, b) => {
    for (const key of keys) {
      const difference = compareForOrder(a[key], b[key]);
      if (difference !== 0) return difference;
    }
    return 0;
  });
}
