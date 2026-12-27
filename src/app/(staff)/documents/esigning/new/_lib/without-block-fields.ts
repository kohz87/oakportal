import type { WizardSignatureBlock } from "./signature-block-fields";
import type { WizardField } from "./wizard-types";

const SAME_PLACE = 0.0001;

// The fields without those that stand on the lines of this block: whoever is chosen for it now takes their place.
export function withoutBlockFields(fields: readonly WizardField[], block: Pick<WizardSignatureBlock, "documentId" | "lines">): WizardField[] {
  const isOn = (field: WizardField) =>
    field.documentId === block.documentId &&
    block.lines.some((line) => line.kind === field.kind && line.page === field.page && (["x", "y", "width", "height"] as const).every((side) => Math.abs(line.rect[side] - field.rect[side]) <= SAME_PLACE));
  return fields.filter((field) => !isOn(field));
}
