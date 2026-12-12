"use client";

import { Button } from "@/components/ui";
import { zoomStep } from "../_lib/zoom-step";

// Zoom out, fit width, zoom in, and Open PDF (a new tab, so the signing page keeps its answers).
export function ViewerToolbar({ zoom, onZoom, openHref, name }: { zoom: number; onZoom(next: number): void; openHref: string; name?: string }) {
  const smaller = zoomStep(zoom, "out");
  const larger = zoomStep(zoom, "in");
  return (
    <div className="sgn-tools">
      {name ? <b className="sgn-doc-name">{name}</b> : null}
      <Button size="sm" aria-label="Zoom out" disabled={smaller === zoom} onClick={() => onZoom(smaller)}>
        −
      </Button>
      <span className="foot-note" aria-live="polite">
        {`${Math.round(zoom * 100)}%`}
      </span>
      <Button size="sm" aria-label="Zoom in" disabled={larger === zoom} onClick={() => onZoom(larger)}>
        +
      </Button>
      <Button size="sm" disabled={zoom === 1} onClick={() => onZoom(1)}>
        Fit width
      </Button>
      <a className="btn sm" href={openHref} target="_blank" rel="noopener noreferrer">
        Open PDF
      </a>
    </div>
  );
}
