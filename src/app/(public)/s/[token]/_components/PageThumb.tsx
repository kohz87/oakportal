"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { renderPdfPage } from "@/app/(staff)/documents/esigning/new/_components/render-pdf-page";
import type { PageSize } from "../_lib/signing-model";
import { useNearScreen } from "./use-near-screen";

// One page in the rail beside the document: a small picture, its number, and a mark when the signer has fields on it: a dot, then a tick once they are filled.
export function PageThumb({
  src,
  pageNumber,
  size,
  on,
  marked,
  done = false,
  onPage,
}: {
  src: string;
  pageNumber: number;
  size: PageSize | null;
  on: boolean;
  marked: boolean;
  done?: boolean;
  onPage(page: number): void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const near = useNearScreen(buttonRef, "200px");
  const height = size ? Math.round((160 * size.height) / size.width) : 207;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !near || !size) return;
    const job = renderPdfPage(src, pageNumber, canvas, 160);
    return () => job.cancel();
  }, [near, size, src, pageNumber]);

  return (
    <button
      ref={buttonRef}
      type="button"
      className={on ? "sgn-thumb on" : "sgn-thumb"}
      aria-label={"Page " + pageNumber + (marked ? (done ? ", your fields are done" : ", has your fields") : "")}
      aria-current={on ? "page" : undefined}
      onClick={() => onPage(pageNumber)}
    >
      <canvas ref={canvasRef} width={160} height={height} />
      <span className="sgn-thumb-n">{pageNumber}</span>
      {marked && !done ? <span className="sgn-thumb-dot" aria-hidden="true" /> : null}
      {marked && done ? (
        <span className="sgn-thumb-done" aria-hidden="true">
          <Icon name="check" size={12} />
        </span>
      ) : null}
    </button>
  );
}
