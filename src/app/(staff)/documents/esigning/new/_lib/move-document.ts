import type { WizardDocument } from "./wizard-types";

// The documents in a new order: the one at `from` moves to position `to`. Out of range or equal positions keep the order.
export function moveDocument(documents: readonly WizardDocument[], from: number, to: number): WizardDocument[] {
  const copy = [...documents];
  const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < copy.length;
  if (!inRange(from) || !inRange(to) || from === to) return copy;
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}
