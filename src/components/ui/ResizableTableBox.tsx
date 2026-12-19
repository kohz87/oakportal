"use client";

import { useId, useRef, type ReactNode } from "react";
import { useColumnResize } from "./use-column-resize";

// A box around a hand-built table whose header cells can be resized. The table must be its direct child, and each
// header cell that should resize carries a data-col. Widths are saved under tableId when one is given.
export function ResizableTableBox({ tableId, children }: { tableId?: string; children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const boxId = useId();
  const { css, handles } = useColumnResize({ boxRef, boxId, tableId, refresh: children });
  return (
    <div ref={boxRef} className="t-own" data-box={boxId}>
      {css ? <style>{css}</style> : null}
      {children}
      {handles}
    </div>
  );
}
