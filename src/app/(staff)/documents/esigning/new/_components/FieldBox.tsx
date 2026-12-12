"use client";

import { useRef, type CSSProperties } from "react";
import { moveRect } from "../_lib/move-rect";
import { resizeRect } from "../_lib/resize-rect";
import { toFraction } from "../_lib/to-fraction";
import type { WizardField } from "../_lib/wizard-types";

const MIN_WIDTH = 0.04;
const MIN_HEIGHT = 0.03;

export interface FieldBoxProps {
  field: WizardField;
  colour: string;
  label: string;
  selected: boolean;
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
  resizing: boolean;
  moved: boolean;
}

// One placed field on the page. Drag the box to move it; drag its corner to resize it.
export function FieldBox({ field, colour, label, selected, readOnly, onSelect, onRect, onCommit }: FieldBoxProps) {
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
      className={"fld" + (selected ? " sel" : "")}
      style={style}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (readOnly) return;
        event.stopPropagation();
        event.preventDefault();
        // preventDefault keeps focus where it is, so leave a name box here, which saves what was typed in it.
        if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
        onSelect(field.key);
        const page = event.currentTarget.closest(".fpage");
        if (!page) return;
        const box = page.getBoundingClientRect();
        const resizing = (event.target as HTMLElement).classList.contains("rz");
        drag.current = { x: event.clientX, y: event.clientY, rect: field.rect, pageWidth: box.width, pageHeight: box.height, resizing, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) return;
        const dx = toFraction(event.clientX - start.x, start.pageWidth);
        const dy = toFraction(event.clientY - start.y, start.pageHeight);
        if (Math.abs(dx) + Math.abs(dy) > 0.004) start.moved = true;
        const rect = start.resizing
          ? resizeRect(start.rect, dx, dy, MIN_WIDTH, MIN_HEIGHT)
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
      {readOnly ? null : <span className="rz" aria-hidden="true" />}
    </div>
  );
}
