"use client";

import { useEffect, useRef, useState } from "react";
import { loadPdfDocument } from "@/app/(staff)/documents/esigning/new/_components/load-pdf-document";
import { renderPdfPage } from "@/app/(staff)/documents/esigning/new/_components/render-pdf-page";
import { Button } from "@/components/ui";

// One page drawn with pdf.js, only while it is near the screen. Far away its canvas is freed, so a long document on a phone
// keeps only a few pages in memory. Canvases are capped at 1600 px wide.
export function PageCanvas({ src, pageNumber, near }: { src: string; pageNumber: number; near: boolean }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [status, setStatus] = useState<"idle" | "drawing" | "ready" | "error">("idle");
  const [attempt, setAttempt] = useState(0);
  const drawn = useRef(false);

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    if (typeof ResizeObserver === "undefined") {
      setWidth(element.getBoundingClientRect().width);
      return;
    }
    const observer = new ResizeObserver((entries) => setWidth(Math.round(entries[0]?.contentRect.width ?? 0)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!near) {
      canvas.width = 0;
      canvas.height = 0;
      setStatus("idle");
      // Frees the page's cached drawing data too (only if it was ever drawn); best effort.
      if (!drawn.current) return;
      drawn.current = false;
      void loadPdfDocument(src)
        .then((pdf) => pdf.getPage(pageNumber))
        .then((page) => page.cleanup())
        .catch(() => undefined);
      return;
    }
    if (width <= 0) return;
    let live = true;
    setStatus("drawing");
    drawn.current = true;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const job = renderPdfPage(src, pageNumber, canvas, Math.min(1600, Math.round(width * scale)));
    job.done.then(
      (size) => {
        if (live && size) setStatus("ready");
      },
      () => {
        if (live) setStatus("error");
      },
    );
    return () => {
      live = false;
      job.cancel();
    };
  }, [near, width, src, pageNumber, attempt]);

  return (
    <div ref={wrapRef} className="sgn-canvas-wrap">
      <canvas ref={canvasRef} aria-label={"Page " + pageNumber} hidden={status === "error"} />
      {status === "drawing" ? (
        <p className="sgn-page-status" role="status">
          Loading page…
        </p>
      ) : null}
      {status === "error" ? (
        <div className="sgn-page-status bad" role="alert">
          <p>This page could not be drawn.</p>
          <Button size="sm" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </Button>
        </div>
      ) : null}
    </div>
  );
}
