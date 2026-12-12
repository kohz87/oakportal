// The keys of the placed fields that overlap another field on the same page of the same document. Touching edges do not count.
import { rectsOverlap } from "./rects-overlap";
import type { WizardField } from "./wizard-types";

export function overlappingFields(fields: readonly WizardField[]): Set<string> {
  const keys = new Set<string>();
  for (let i = 0; i < fields.length; i++) {
    for (let j = i + 1; j < fields.length; j++) {
      const a = fields[i];
      const b = fields[j];
      if (a.documentId !== b.documentId || a.page !== b.page) continue;
      if (rectsOverlap(a.rect, b.rect)) {
        keys.add(a.key);
        keys.add(b.key);
      }
    }
  }
  return keys;
}
