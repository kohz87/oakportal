// Whether two boxes on a page cover some of the same ground. Touching edges do not count.
import type { FieldRect } from "./field-rect";

const OVERLAP = 1e-6;

export function rectsOverlap(a: FieldRect, b: FieldRect): boolean {
  const across = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const down = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return across > OVERLAP && down > OVERLAP;
}
