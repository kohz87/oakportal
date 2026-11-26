"use client";

import { FieldBox } from "./FieldBox";
import { PdfPageCanvas } from "./PdfPageCanvas";
import { fieldPresetFor } from "../_lib/field-preset-for";
import { signerColour } from "../_lib/signer-colour";
import { toFraction } from "../_lib/to-fraction";
import type { FieldPreset } from "../_lib/field-presets";
import type { FieldRect } from "../_lib/field-rect";
import { placeRect } from "../_lib/place-rect";
import type { WizardField, WizardSigner } from "../_lib/wizard-types";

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
}

// One page with its field boxes. A click places the chosen field; boxes are dragged on top of the page.
export function FieldCanvas(props: FieldCanvasProps) {
  const { src, pageNumber, fields, signers, selectedKey, tool, readOnly = false } = props;
  const signerIndex = (id: string) => Math.max(0, signers.findIndex((signer) => signer.id === id));
  const nameOf = (id: string) => signers.find((signer) => signer.id === id)?.name ?? "Signer";
  return (
    <div
      className={"pdf fpage" + (tool && !readOnly ? " esg-cross" : "")}
      onPointerDown={(event) => {
        if (readOnly || !tool) return;
        if ((event.target as HTMLElement).closest(".fld")) return;
        const box = event.currentTarget.getBoundingClientRect();
        const x = toFraction(event.clientX - box.left, box.width);
        const y = toFraction(event.clientY - box.top, box.height);
        props.onPlace(placeRect(x, y, { width: tool.width, height: tool.height }));
      }}
    >
      <PdfPageCanvas src={src} pageNumber={pageNumber} />
      {fields.map((field) => (
        <FieldBox
          key={field.key}
          field={field}
          colour={signerColour(signerIndex(field.signerId))}
          label={fieldPresetFor(field.kind).label + " · " + nameOf(field.signerId).split(" ")[0]}
          selected={selectedKey === field.key}
          readOnly={readOnly}
          onSelect={(key) => props.onSelect(key)}
          onRect={props.onRect}
          onCommit={props.onCommit}
        />
      ))}
    </div>
  );
}
