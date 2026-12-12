"use client";

import { useRef } from "react";
import { FieldBox } from "./FieldBox";
import { FieldToolbar } from "./FieldToolbar";
import { PdfPageCanvas } from "./PdfPageCanvas";
import { fieldPresetFor } from "../_lib/field-preset-for";
import { fieldSummary } from "../_lib/field-summary";
import { signerColour } from "../_lib/signer-colour";
import { toFraction } from "../_lib/to-fraction";
import type { FieldPreset } from "../_lib/field-presets";
import type { FieldRect } from "../_lib/field-rect";
import { placeRect } from "../_lib/place-rect";
import { overlappingFields } from "../_lib/overlapping-fields";
import type { WizardField, WizardSigner } from "../_lib/wizard-types";

// A press that moves further than this is a scroll or a drag, not a tap.
const TAP_SLOP_PX = 6;

export interface FieldCanvasProps {
  src: string;
  pageNumber: number;
  fields: WizardField[];
  signers: WizardSigner[];
  selectedKey: string | null;
  tool: FieldPreset | null;
  readOnly?: boolean;
  onPlace: (rect: FieldRect) => void;
  onSelect: (key: string | null) => void;
  onRect: (key: string, rect: FieldRect) => void;
  onCommit: () => void;
  // Given, the selected field shows a small toolbar with a Delete button.
  onDelete?: () => void;
  // Given to the page itself, so a link to a problem can put focus on it.
  id?: string;
  // Given, Enter on the focused page places the armed field.
  onPlaceCentre?: () => void;
  onPageSize?: (size: { width: number; height: number }) => void;
}

// One page with its field boxes. A tap (no more than 6 px of movement) places the chosen field, so a swipe scrolls the
// page instead; boxes are dragged on top of the page. With nothing armed, a tap on the empty page lets go of the field.
export function FieldCanvas(props: FieldCanvasProps) {
  const { src, pageNumber, fields, signers, selectedKey, tool, readOnly = false } = props;
  const signerIndex = (id: string) => Math.max(0, signers.findIndex((signer) => signer.id === id));
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const selectedField = fields.find((field) => field.key === selectedKey) ?? null;
  const nameOf = (id: string) => signers.find((signer) => signer.id === id)?.name ?? "Signer";
  const overlaps = overlappingFields(fields);
  return (
    <div
      id={props.id}
      className={"pdf fpage" + (tool && !readOnly ? " esg-cross" : "")}
      tabIndex={readOnly ? undefined : 0}
      role={readOnly ? undefined : "application"}
      aria-label={readOnly ? undefined : "Page " + pageNumber + (tool ? ". Press Enter to place the chosen field" : "")}
      onKeyDown={(event) => {
        // Only the page itself: Enter on a field or on the field toolbar is theirs.
        if (readOnly || !tool || event.key !== "Enter" || event.target !== event.currentTarget) return;
        event.preventDefault();
        props.onPlaceCentre?.();
      }}
      onPointerDown={(event) => {
        press.current = null;
        if (readOnly) return;
        if ((event.target as HTMLElement).closest(".fld, .fld-bar")) return;
        press.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onPointerCancel={() => {
        press.current = null;
      }}
      onPointerUp={(event) => {
        const start = press.current;
        press.current = null;
        if (readOnly || !start || start.id !== event.pointerId) return;
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP_PX) return;
        if (!tool) return props.onSelect(null);
        const box = event.currentTarget.getBoundingClientRect();
        const x = toFraction(event.clientX - box.left, box.width);
        const y = toFraction(event.clientY - box.top, box.height);
        props.onPlace(placeRect(x, y, { width: tool.width, height: tool.height }));
      }}
    >
      <PdfPageCanvas src={src} pageNumber={pageNumber} onPageSize={props.onPageSize} />
      {fields.map((field) => (
        <FieldBox
          key={field.key}
          field={field}
          colour={signerColour(signerIndex(field.signerId))}
          label={
            (field.label.trim() || fieldPresetFor(field.kind).label) +
            " · " +
            nameOf(field.signerId).split(" ")[0] +
            (field.kind === "CHECKBOX" && field.required ? " · must tick" : "")
          }
          selected={selectedKey === field.key}
          overlapping={overlaps.has(field.key)}
          readOnly={readOnly}
          onSelect={(key) => props.onSelect(key)}
          onRect={props.onRect}
          onCommit={props.onCommit}
        />
      ))}
      {selectedField && props.onDelete && !readOnly ? (
        <FieldToolbar field={selectedField} summary={fieldSummary(selectedField.kind, signers, selectedField.signerId)} onDelete={props.onDelete} />
      ) : null}
    </div>
  );
}
