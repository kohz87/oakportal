"use client";

import { useEffect, useRef, useState } from "react";
import { renderPdfPage } from "./render-pdf-page";

export interface PdfPageCanvasProps {
  src: string;
  pageNumber: number;
  // Called once the page is drawn, with its size in PDF points.
  onPageSize?: (size: { width: number; height: number }) => void;
}

// One page of an envelope document, drawn to a canvas at the width of its box.
export function PdfPageCanvas({ src, pageNumber, onPageSize }: PdfPageCanvasProps) {
  const sizeRef = useRef(onPageSize);
  useEffect(() => {
    sizeRef.current = onPageSize;
  });
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    let active = true;
    const job = renderPdfPage(src, pageNumber, canvas, Math.min(width, 900));
    job.done.then(
      (size) => {
        if (!active) return;
        setError(null);
        if (size) sizeRef.current?.(size);
      },
      () => {
        if (active) setError("This page could not be drawn. Download the PDF instead.");
      },
    );
    return () => {
      active = false;
      job.cancel();
    };
  }, [src, pageNumber, width]);

  return (
    <div ref={wrapRef} className="esg-fill">
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
      <canvas ref={canvasRef} aria-label={"Page " + pageNumber} className="esg-canvas" />
    </div>
  );
}
