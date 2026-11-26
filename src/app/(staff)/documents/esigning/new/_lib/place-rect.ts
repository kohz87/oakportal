import { clampRect } from "./clamp-rect";
import type { FieldRect } from "./field-rect";

// A new box of the given size, centred on the click point and kept on the page.
export function placeRect(pointX: number, pointY: number, size: { width: number; height: number }): FieldRect {
  return clampRect(
    { x: pointX - size.width / 2, y: pointY - size.height / 2, width: size.width, height: size.height },
    size.width,
    size.height,
  );
}
