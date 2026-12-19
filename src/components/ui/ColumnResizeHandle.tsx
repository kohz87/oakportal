"use client";

import { useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { columnResizeStep } from "./column-resize-step";

export interface ColumnResizeHandleProps {
  label: string;
  /** current width, min and max in px, for aria-valuenow/min/max */
  now: number;
  min: number;
  max: number;
  onStart: () => void;
  onMove: (deltaPx: number) => void;
  onEnd: () => void;
  onKey: (deltaPx: number) => void;
  onReset: () => void;
}

// The grip on a header cell's right edge. Dragging or the arrow keys move the border; double-click or Home resets the
// table's widths. It never sorts the column: a click on it stops here.
export function ColumnResizeHandle({ label, now, min, max, onStart, onMove, onEnd, onKey, onReset }: ColumnResizeHandleProps) {
  // A ref, not a variable: the drag survives the re-renders its own moves cause.
  const startX = useRef<number | null>(null);
  const stop = (event: { stopPropagation(): void; preventDefault(): void }) => {
    event.stopPropagation();
    event.preventDefault();
  };
  const finish = (event: PointerEvent<HTMLSpanElement>) => {
    if (startX.current === null) return;
    startX.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    onEnd();
  };
  return (
    <span
      className="col-grip"
      role="separator"
      aria-orientation="vertical"
      aria-label={"Resize " + label + " column"}
      aria-valuenow={Math.round(now)}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(max)}
      tabIndex={0}
      onPointerDown={(event: PointerEvent<HTMLSpanElement>) => {
        if (event.button !== 0) return;
        stop(event);
        event.currentTarget.setPointerCapture?.(event.pointerId);
        startX.current = event.clientX;
        onStart();
      }}
      onPointerMove={(event: PointerEvent<HTMLSpanElement>) => {
        if (startX.current !== null) onMove(event.clientX - startX.current);
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onKeyDown={(event: KeyboardEvent<HTMLSpanElement>) => {
        const step = columnResizeStep(event);
        if (step !== null) {
          stop(event);
          onKey(step);
        } else if (event.key === "Home") {
          stop(event);
          onReset();
        }
      }}
      onDoubleClick={(event: MouseEvent<HTMLSpanElement>) => {
        stop(event);
        onReset();
      }}
      onClick={(event: MouseEvent<HTMLSpanElement>) => stop(event)}
    />
  );
}
