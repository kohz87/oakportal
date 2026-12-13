import type { FieldRect } from "./field-rect";

export type ResizeCorner = "nw" | "ne" | "sw" | "se";

// Resizes by dragging one corner; dw and dh are how far the pointer moved. The opposite corner stays put and the box
// stays on the page.
export function resizeRect(rect: FieldRect, dw: number, dh: number, minWidth: number, minHeight: number, corner: ResizeCorner = "se"): FieldRect {
  const west = corner === "nw" || corner === "sw";
  const north = corner === "nw" || corner === "ne";
  const right = rect.x + rect.width;
  const bottom = rect.y + rect.height;
  const width = Math.min(west ? right : 1 - rect.x, Math.max(minWidth, rect.width + (west ? -dw : dw)));
  const height = Math.min(north ? bottom : 1 - rect.y, Math.max(minHeight, rect.height + (north ? -dh : dh)));
  return { x: west ? right - width : rect.x, y: north ? bottom - height : rect.y, width, height };
}
