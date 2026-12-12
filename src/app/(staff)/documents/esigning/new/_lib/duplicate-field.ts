// A copy of a placed field with a new key, in the nearest free spot: below, right, above, left, then anywhere on the page.
import type { FieldRect } from "./field-rect";
import { FIELD_GAP, freeFieldRect } from "./free-field-rect";
import { localId } from "./local-id";
import { moveRect } from "./move-rect";
import type { WizardField } from "./wizard-types";

export function duplicateField(field: WizardField, fields: readonly WizardField[]): WizardField {
  const { x, y, width, height } = field.rect;
  const beside: FieldRect[] = [
    { x, y: y + height + FIELD_GAP, width, height },
    { x: x + width + FIELD_GAP, y, width, height },
    { x, y: y - height - FIELD_GAP, width, height },
    { x: x - width - FIELD_GAP, y, width, height },
  ];
  const anywhere: FieldRect[] = [];
  for (let row = 0; row <= 100; row++) {
    for (let column = 0; column <= 20; column++) anywhere.push({ x: column / 20, y: row / 100, width, height });
  }
  const far = (spot: FieldRect) => Math.hypot(spot.x - x, spot.y - y);
  anywhere.sort((a, b) => far(a) - far(b));
  // A page with no room left still gets a copy that can be told from its original.
  const down = moveRect(field.rect, 0.02, 0.02);
  const nudged = down.x === x && down.y === y ? moveRect(field.rect, -0.02, -0.02) : down;
  const rect = freeFieldRect(fields, field, [...beside, ...anywhere]) ?? nudged;
  return { ...field, key: localId(), rect };
}
