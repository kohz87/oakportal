import type { FieldRect } from "./field-rect";

// Resizes from the bottom-right corner. The box keeps its top-left corner and stays on the page.
export function resizeRect(rect: FieldRect, dw: number, dh: number, minWidth: number, minHeight: number): FieldRect {
  const width = Math.min(1 - rect.x, Math.max(minWidth, rect.width + dw));
  const height = Math.min(1 - rect.y, Math.max(minHeight, rect.height + dh));
  return { x: rect.x, y: rect.y, width, height };
}
