import { ConflictError } from "@/lib/errors";
import { DOCUMENTS_CHANGED_MESSAGE } from "@/lib/esigning/documents-changed-message";

// Refuses a page that showed other documents than the envelope holds now: one was finalised again, added or taken out since. seen is the
// fingerprint of each document as the page got it, by its id in the envelope. Call it with the envelope's row locked.
export function assertDocumentsSeen(documents: readonly { id: string; originalHash: string }[], seen: Readonly<Record<string, string>>): void {
  const same = documents.length === Object.keys(seen).length && documents.every((document) => Object.hasOwn(seen, document.id) && seen[document.id] === document.originalHash);
  if (!same) throw new ConflictError(DOCUMENTS_CHANGED_MESSAGE);
}
