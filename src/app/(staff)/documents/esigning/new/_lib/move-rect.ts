import { clampRect } from "./clamp-rect";
import type { FieldRect } from "./field-rect";

// Moves a box by a fraction offset and keeps it on the page.
export function moveRect(rect: FieldRect, dx: number, dy: number): FieldRect {
  return clampRect({ ...rect, x: rect.x + dx, y: rect.y + dy }, rect.width, rect.height);
}
