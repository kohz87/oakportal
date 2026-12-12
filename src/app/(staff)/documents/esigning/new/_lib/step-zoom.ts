// Zoom is a multiple of the page fitted to the width of its box, so 1 is "Fit width".
export const ZOOM_FIT = 1;
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 0.25;

// One step of zoom in (1) or out (-1), kept between the smallest and the largest zoom.
export function stepZoom(zoom: number, direction: 1 | -1): number {
  const next = Math.round((zoom + direction * ZOOM_STEP) * 100) / 100;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next));
}
