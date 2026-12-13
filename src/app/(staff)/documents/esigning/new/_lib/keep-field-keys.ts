// The saved list comes back with new keys and in its own order. A field that did not change keeps the object it had,
// in the order it had, so undo and the selection still know it; fields that are really new go at the end.
import type { WizardField } from "./wizard-types";

const SAME_PLACE = 0.0001;

export function keepFieldKeys(previous: readonly WizardField[], saved: readonly WizardField[]): WizardField[] {
  const added = [...saved];
  const kept = previous.filter((old) => {
    const index = added.findIndex(
      (field) =>
        field.documentId === old.documentId &&
        field.page === old.page &&
        field.signerId === old.signerId &&
        field.kind === old.kind &&
        field.required === old.required &&
        // The server trims names as it saves them.
        field.label.trim() === old.label.trim() &&
        (["x", "y", "width", "height"] as const).every((side) => Math.abs(field.rect[side] - old.rect[side]) <= SAME_PLACE),
    );
    if (index < 0) return false;
    added.splice(index, 1);
    return true;
  });
  return [...kept, ...added];
}
