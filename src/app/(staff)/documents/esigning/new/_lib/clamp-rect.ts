import type { FieldRect } from "./field-rect";

// Keeps a box on the page and at least the given minimum size.
export function clampRect(rect: FieldRect, minWidth: number, minHeight: number): FieldRect {
  const width = Math.min(1, Math.max(minWidth, rect.width));
  const height = Math.min(1, Math.max(minHeight, rect.height));
  const x = Math.min(1 - width, Math.max(0, rect.x));
  const y = Math.min(1 - height, Math.max(0, rect.y));
  return { x, y, width, height };
}
