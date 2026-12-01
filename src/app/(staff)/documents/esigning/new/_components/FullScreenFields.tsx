"use client";

import { useReducer, useRef, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui";
import { useOverlay } from "@/components/ui/useOverlay";
import { ZOOM_MAX, ZOOM_MIN } from "../_lib/step-zoom";
import { zoomReducer } from "../_lib/zoom-reducer";
import { useFullScreenLock } from "./use-full-screen-lock";

export interface FullScreenFieldsProps {
  docName: string;
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
  onDone: () => void;
  // The field type and signer lists.
  tools: ReactNode;
  // The actions for the selected field, when there is one.
  actions: ReactNode;
  // The page canvas itself: the same one the normal view shows, so there is a single copy of the fields.
  children: ReactNode;
}

// The page filling the screen for placing fields: zoom, page buttons and a top bar, with the tools and the selected field's
// actions at the bottom. Escape or Done goes back to the same page and selection.
export function FullScreenFields(props: FullScreenFieldsProps) {
  const { docName, page, pageCount, onPage, onDone, tools, actions, children } = props;
  const panelRef = useRef<HTMLDivElement>(null);
  const [zoom, dispatch] = useReducer(zoomReducer, ZOOM_MIN);
  useOverlay(true, panelRef, onDone);
  useFullScreenLock();
  return createPortal(
    <div className="fs-wrap" role="region" aria-label="Full screen page" ref={panelRef} tabIndex={-1}>
      <header className="fs-top">
        <b className="fs-name">{docName}</b>
        <span className="fs-pg">
          Page {page} of {pageCount}
        </span>
        <Button size="sm" variant="primary" onClick={onDone}>
          Done
        </Button>
      </header>
      <div className="fs-nav">
        <Button size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <span className="fs-zoom">
          <Button size="sm" aria-label="Zoom out" disabled={zoom <= ZOOM_MIN} onClick={() => dispatch("out")}>
            −
          </Button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <Button size="sm" aria-label="Zoom in" disabled={zoom >= ZOOM_MAX} onClick={() => dispatch("in")}>
            +
          </Button>
          <Button size="sm" disabled={zoom === ZOOM_MIN} onClick={() => dispatch("fit")}>
            Fit
          </Button>
        </span>
        <Button size="sm" disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
      <div className="fs-body">
        <div className="fs-page" style={{ "--zoom": zoom } as CSSProperties}>
          {children}
        </div>
      </div>
      <footer className="fs-bottom">
        {actions}
        {tools}
      </footer>
    </div>,
    document.body,
  );
}
