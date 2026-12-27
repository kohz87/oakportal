// How large somebody wants to see the pages: a part of their size on paper, or as wide as there is room.
export type SheetZoom = number | "fit";
// What is shown: the size, the size at which the pages fill their place, and whether the screen is so narrow that the text is laid out for reading instead (run-sheets.ts).
export type SeenZoom = { zoom: number; fit: number; flow: boolean };

export const ZOOM_STEPS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2] as const;
const MOST = 2;

// The size the pages get. fit: the size at which they are as wide as their place. They never get wider, so nothing scrolls sideways.
export function sheetZoom(wish: SheetZoom, fit: number): number {
  return Math.min(fit, wish === "fit" ? MOST : wish);
}
