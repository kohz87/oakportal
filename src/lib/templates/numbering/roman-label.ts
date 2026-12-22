const STEPS = [
  [1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
] as const;

// The small Roman numeral of a number from 1 up.
export function romanLabel(n: number): string {
  let left = n;
  let out = "";
  for (const [value, letters] of STEPS) {
    for (; left >= value; left -= value) out += letters;
  }
  return out;
}
