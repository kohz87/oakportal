"use client";

// Zoom out, zoom in and fit width for both views of step 3. The buttons stop at the smallest and largest zoom.
import { Button } from "@/components/ui";
import { ZOOM_FIT, ZOOM_MAX, ZOOM_MIN } from "../_lib/step-zoom";
import type { ZoomAction } from "../_lib/zoom-reducer";

export function ZoomControls({ zoom, onZoom }: { zoom: number; onZoom: (action: ZoomAction) => void }) {
  return (
    <span className="fs-zoom" role="toolbar" aria-label="Zoom">
      <Button size="sm" aria-label="Zoom out" disabled={zoom <= ZOOM_MIN} onClick={() => onZoom("out")}>
        −
      </Button>
      <span aria-live="polite">{Math.round(zoom * 100) + "%"}</span>
      <Button size="sm" aria-label="Zoom in" disabled={zoom >= ZOOM_MAX} onClick={() => onZoom("in")}>
        +
      </Button>
      <Button size="sm" disabled={zoom === ZOOM_FIT} onClick={() => onZoom("fit")}>
        Fit width
      </Button>
    </span>
  );
}
