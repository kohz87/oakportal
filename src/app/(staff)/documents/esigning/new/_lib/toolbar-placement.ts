import type { FieldRect } from "./field-rect";

export interface ToolbarPlacement {
  // Above the field, below it, or (when neither fits on the page) inside its top edge.
  vertical: "above" | "below" | "inside";
  // Distance from the left edge of the page in pixels: lined up with the field, pulled back so the bar stays on the page.
  left: number;
}

// Where the small toolbar of the selected field goes so that it stays on the page and never sits on the resize handle
// (the bottom right corner of the field). Sizes are in pixels; the field is in page fractions.
export function toolbarPlacement(
  rect: FieldRect,
  page: { width: number; height: number },
  bar: { width: number; height: number },
  gap = 6,
): ToolbarPlacement {
  const room = bar.height + gap;
  const vertical = rect.y * page.height >= room ? "above" : (1 - rect.y - rect.height) * page.height >= room ? "below" : "inside";
  const left = Math.max(0, Math.min(rect.x * page.width, page.width - bar.width));
  return { vertical, left };
}
