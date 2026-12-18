"use client";

// The right column's first card on step 3: the current document's name, then Full screen and the zoom controls.
import { Button } from "@/components/ui";
import type { ZoomAction } from "../_lib/zoom-reducer";
import { ZoomControls } from "./ZoomControls";

export interface FieldViewCardProps {
  docName: string;
  zoom: number;
  onZoom: (action: ZoomAction) => void;
  onFullScreen: () => void;
  showZoom: boolean; // false while full screen is open (it has its own)
}

export function FieldViewCard({ docName, zoom, onZoom, onFullScreen, showZoom }: FieldViewCardProps) {
  return (
    <section className="card esg-view-card" aria-label="Document view">
      <b className="esg-view-name">{docName}</b>
      <div className="esg-view-row">
        <Button size="sm" icon="maximise" onClick={onFullScreen}>
          Full screen
        </Button>
        {showZoom ? <ZoomControls zoom={zoom} onZoom={onZoom} /> : null}
      </div>
    </section>
  );
}
