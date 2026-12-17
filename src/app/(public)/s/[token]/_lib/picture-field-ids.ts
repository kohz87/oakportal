import type { PictureFieldIds, SignDocument } from "./signing-model";
import { pictureKind } from "./picture-kind";

// The signature and initials box ids across every document, in document order and then field order.
export function pictureFieldIds(documents: SignDocument[]): PictureFieldIds {
  const ids: PictureFieldIds = { signature: [], initials: [] };
  for (const doc of documents) {
    for (const field of doc.fields) {
      const kind = pictureKind(field.type);
      if (kind) ids[kind].push(field.id);
    }
  }
  return ids;
}
