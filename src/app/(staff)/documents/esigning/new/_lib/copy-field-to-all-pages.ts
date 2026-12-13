// The new copies that put one field on every other page of its document. A page that already has the same field in the same place is skipped.
import { localId } from "./local-id";
import type { WizardField } from "./wizard-types";

const SAME_PLACE = 0.005;

export function copyFieldToAllPages(fields: readonly WizardField[], field: WizardField, pageCount: number): WizardField[] {
  const copies: WizardField[] = [];
  for (let page = 1; page <= pageCount; page++) {
    if (page === field.page) continue;
    const taken = fields.some(
      (other) =>
        other.documentId === field.documentId &&
        other.page === page &&
        other.signerId === field.signerId &&
        other.kind === field.kind &&
        Math.abs(other.rect.x - field.rect.x) <= SAME_PLACE &&
        Math.abs(other.rect.y - field.rect.y) <= SAME_PLACE,
    );
    if (!taken) copies.push({ ...field, key: localId(), page });
  }
  return copies;
}
