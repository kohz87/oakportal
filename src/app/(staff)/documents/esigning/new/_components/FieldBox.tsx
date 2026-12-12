"use client";

import { useRef, type CSSProperties } from "react";
import { moveRect } from "../_lib/move-rect";
import { resizeRect, type ResizeCorner } from "../_lib/resize-rect";
import { toFraction } from "../_lib/to-fraction";
import type { WizardField } from "../_lib/wizard-types";

const MIN_WIDTH = 0.04;
const MIN_HEIGHT = 0.03;

export interface FieldBoxProps {
  field: WizardField;
  colour: string;
  label: string;
  selected: boolean;
  // It sits on top of another field on this page.
  overlapping?: boolean;
  readOnly: boolean;
  onSelect: (key: string) => void;
  onRect: (key: string, rect: WizardField["rect"]) => void;
  onCommit: () => void;
}

interface DragStart {
  x: number;
  y: number;
  rect: WizardField["rect"];
  pageWidth: number;
  pageHeight: number;
  // The corner being dragged; null when the whole box is moved.
  corner: ResizeCorner | null;
  moved: boolean;
}

// One placed field on the page. Drag the box to move it; drag a corner to resize it.
export function FieldBox({ field, colour, label, selected, overlapping = false, readOnly, onSelect, onRect, onCommit }: FieldBoxProps) {
  const drag = useRef<DragStart | null>(null);
  // Position and size are fractions of the page, handed to the stylesheet as custom properties.
  const style = {
    "--x": field.rect.x * 100 + "%",
    "--y": field.rect.y * 100 + "%",
    "--w": field.rect.width * 100 + "%",
    "--h": field.rect.height * 100 + "%",
    "--c": colour,
  } as CSSProperties;
  return (
    <div
      className={"fld" + (selected ? " sel" : "") + (overlapping ? " ovl" : "")}
      style={style}
      tabIndex={readOnly ? undefined : 0}
      role={readOnly ? undefined : "button"}
      aria-pressed={readOnly ? undefined : selected}
      aria-label={readOnly ? undefined : label + (overlapping ? ", overlaps another field" : "")}
      title={overlapping ? "This field overlaps another" : undefined}
      onFocus={readOnly ? undefined : () => onSelect(field.key)}
      onKeyDown={(event) => {
        if (readOnly || (event.key !== "Enter" && event.key !== " ") || event.target !== event.currentTarget) return;
        event.preventDefault();
        onSelect(field.key);
      }}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (readOnly) return;
        event.stopPropagation();
        event.preventDefault();
        // preventDefault keeps focus where it is, so leave a name box here, which saves what was typed in it.
        if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
        // It also stops the browser focusing the box, so do that here: the keys then act on this field.
        event.currentTarget.focus({ preventScroll: true });
        onSelect(field.key);
        const page = event.currentTarget.closest(".fpage");
        if (!page) return;
        const box = page.getBoundingClientRect();
        const corner = ((event.target as HTMLElement).dataset.corner as ResizeCorner | undefined) ?? null;
        drag.current = { x: event.clientX, y: event.clientY, rect: field.rect, pageWidth: box.width, pageHeight: box.height, corner, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) return;
        const dx = toFraction(event.clientX - start.x, start.pageWidth);
        const dy = toFraction(event.clientY - start.y, start.pageHeight);
        if (Math.abs(dx) + Math.abs(dy) > 0.004) start.moved = true;
        const rect = start.corner
          ? resizeRect(start.rect, dx, dy, MIN_WIDTH, MIN_HEIGHT, start.corner)
          : moveRect(start.rect, dx, dy);
        onRect(field.key, rect);
      }}
      onPointerUp={() => {
        const start = drag.current;
        drag.current = null;
        if (start && start.moved) onCommit();
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    >
      <span className="fl">{label}</span>
      {readOnly ? null : (["nw", "ne", "sw", "se"] as const).map((corner) => <span key={corner} className="rz" data-corner={corner} aria-hidden="true" />)}
    </div>
  );
}
