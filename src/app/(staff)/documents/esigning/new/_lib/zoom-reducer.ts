import { stepZoom, ZOOM_MIN } from "./step-zoom";

export type ZoomAction = "in" | "out" | "fit";

// The zoom of the full screen page: in and out by a step, or back to fitting the width.
export function zoomReducer(zoom: number, action: ZoomAction): number {
  if (action === "fit") return ZOOM_MIN;
  return stepZoom(zoom, action === "in" ? 1 : -1);
}
