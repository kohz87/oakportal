"use client";

import { Button } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { WizardDocument } from "../_lib/wizard-types";
import { PreviewLink } from "./PreviewLink";

const DRAG_TYPE = "text/x-oak-doc";

export interface EnvelopeDocRowProps {
  document: WizardDocument;
  index: number;
  count: number;
  busy: boolean;
  previewHref: string;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}

// One document in "In this envelope": Up and Down move it (keyboard works), dragging moves it too, and Remove asks first (the caller shows that).
export function EnvelopeDocRow({ document, index, count, busy, previewHref, onMove, onRemove }: EnvelopeDocRowProps) {
  const pages = countNoun(document.pageCount, "page");
  return (
    <div
      className="li esg-wrap-row"
      draggable={!busy && count > 1}
      onDragStart={(event) => {
        event.dataTransfer.setData(DRAG_TYPE, String(index));
        event.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(event) => {
        if (Array.from(event.dataTransfer.types).includes(DRAG_TYPE)) event.preventDefault();
      }}
      onDrop={(event) => {
        const raw = event.dataTransfer.getData(DRAG_TYPE);
        if (!raw) return;
        event.preventDefault();
        const from = Number(raw);
        if (Number.isInteger(from)) onMove(from, index);
      }}
    >
      <span className="a">
        <b>{document.name}</b>
        <span>
          {document.sourceLabel} · {pages}
        </span>
      </span>
      <span className="esg-row-acts">
        <PreviewLink href={previewHref} name={document.name} />
        <Button
          size="sm"
          icon="arrowUp"
          aria-label={"Move up: " + document.name}
          disabled={busy || index === 0}
          onClick={() => onMove(index, index - 1)}
        >
          Up
        </Button>
        <Button
          size="sm"
          icon="arrowDown"
          aria-label={"Move down: " + document.name}
          disabled={busy || index === count - 1}
          onClick={() => onMove(index, index + 1)}
        >
          Down
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={onRemove}>
          Remove
        </Button>
      </span>
    </div>
  );
}
