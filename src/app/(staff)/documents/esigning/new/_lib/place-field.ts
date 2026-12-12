import { fieldPresetFor } from "./field-preset-for";
import { localId } from "./local-id";
import { placeRect } from "./place-rect";
import type { WizardField, FieldKind } from "./wizard-types";

// A new field for a click at a point on the page, sized from its preset and centred on the point.
export function placeField(input: {
  pointX: number;
  pointY: number;
  kind: FieldKind;
  documentId: string;
  page: number;
  signerId: string;
}): WizardField {
  const preset = fieldPresetFor(input.kind);
  return {
    key: localId(),
    documentId: input.documentId,
    page: input.page,
    signerId: input.signerId,
    kind: input.kind,
    rect: placeRect(input.pointX, input.pointY, { width: preset.width, height: preset.height }),
    required: true,
    label: "",
  };
}
