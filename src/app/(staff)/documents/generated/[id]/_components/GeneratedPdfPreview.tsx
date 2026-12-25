"use client";

import { useEffect, useRef, useState } from "react";
import { renderPdfPages } from "./render-pdf-pages";

export interface GeneratedPdfPreviewProps {
  src: string;
}

// Draws each page of the document's PDF in the page flow. Nothing scrolls inside this box.
export function GeneratedPdfPreview({ src }: GeneratedPdfPreviewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(0);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const controller = new AbortController();
    const failed = () => {
      if (!controller.signal.aborted) setError("The preview could not be drawn. Download the PDF instead.");
    };
    renderPdfPages(src, host, controller.signal, failed).then(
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

