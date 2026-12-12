import { stepZoom, ZOOM_FIT } from "./step-zoom";

export type ZoomAction = "in" | "out" | "fit";

// The zoom of the step 3 page: in and out by a step, or back to fitting the width.
export function zoomReducer(zoom: number, action: ZoomAction): number {
  if (action === "fit") return ZOOM_FIT;
  return stepZoom(zoom, action === "in" ? 1 : -1);
}
