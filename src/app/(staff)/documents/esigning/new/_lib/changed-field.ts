// Finds the field that an undo or redo changed, so the page can be shown with it. key is null when a field was removed.
import type { WizardField } from "./wizard-types";

export function changedField(
  before: readonly WizardField[],
  after: readonly WizardField[],
): { documentId: string; page: number; key: string | null } | null {
  const beforeByKey = new Map(before.map((field) => [field.key, field]));
  for (const field of after) {
    const old = beforeByKey.get(field.key);
    if (!old || JSON.stringify(old) !== JSON.stringify(field)) {
      return { documentId: field.documentId, page: field.page, key: field.key };
    }
  }
  const afterKeys = new Set(after.map((field) => field.key));
  for (const field of before) {
    if (!afterKeys.has(field.key)) return { documentId: field.documentId, page: field.page, key: null };
  }
  return null;
}
