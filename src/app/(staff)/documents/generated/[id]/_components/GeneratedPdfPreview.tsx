"use client";

import { useEffect, useRef, useState } from "react";
import { renderPdfPages } from "./render-pdf-pages";

export interface GeneratedPdfPreviewProps {
  src: string;
  /** Told true once a page of it is on the screen, false when it cannot be drawn. */
  onDrawn?: (drawn: boolean) => void;
}

// Draws each page of the document's PDF in the page flow. Nothing scrolls inside this box.
export function GeneratedPdfPreview({ src, onDrawn }: GeneratedPdfPreviewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const told = useRef(onDrawn);
  useEffect(() => {
    told.current = onDrawn;
  });
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const controller = new AbortController();
    const failed = () => {
      if (controller.signal.aborted) return;
      setError("The preview could not be drawn. Download the PDF instead.");
      told.current?.(false);
    };
    const drawn = () => {
      if (!controller.signal.aborted) told.current?.(true);
    };
    renderPdfPages(src, host, controller.signal, failed, drawn).then(
      (count) => {
        if (!controller.signal.aborted) setPages(count);
      },
      failed,
    );
    return () => {
      controller.abort();
      host.replaceChildren();
    };
  }, [src]);
  return (
    <div className="stack">
      <div ref={hostRef} className="stack" role="group" aria-label="Document pages" />
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
      {pages > 0 ? <p className="mut">{pages === 1 ? "1 page" : pages + " pages"}</p> : null}
    </div>
  );
}

