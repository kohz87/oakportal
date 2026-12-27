import { ZOOM_STEPS, type SheetZoom } from "./sheet-zoom";

// Whether a kept value is a size the pages can have.
export function isSheetZoom(value: unknown): value is SheetZoom {
  return value === "fit" || (ZOOM_STEPS as readonly unknown[]).includes(value);
}
