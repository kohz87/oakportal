import { sheetZoom, ZOOM_STEPS, type SheetZoom } from "./sheet-zoom";

// Two sizes that show the same percentage are one.
const NEAR = 0.005;

// One step larger (1) or smaller (-1) than what is shown, or null when there is none. A larger one that finds no room is Fit width.
export function stepZoom(wish: SheetZoom, fit: number, way: 1 | -1): SheetZoom | null {
  const now = sheetZoom(wish, fit);
  if (way === -1) return ZOOM_STEPS.findLast((step) => step < now - NEAR) ?? null;
  if (now >= sheetZoom("fit", fit) - NEAR) return null;
  const next = ZOOM_STEPS.find((step) => step > now + NEAR);
  return next === undefined || next >= fit ? "fit" : next;
}
