import { ConflictError } from "@/lib/errors";
import { findDeadRefs } from "@/lib/templates/numbering/find-dead-refs";
import { isWordDocument } from "./is-word-document";

// A document whose text still shows a reference to a section it does not have cannot be finalised. The text itself is read, so the block goes as
// soon as a person mends the sentence, and comes back with an older version. Word documents have no such references.
export function assertNoDeadRefs(doc: { id: string; content: string; contentJson: unknown; metadata: unknown }): void {
  const dead = isWordDocument(doc) ? [] : findDeadRefs(doc.content);
  if (dead.length === 0) return;
  throw new ConflictError(
    (dead.length === 1 ? "1 reference points" : dead.length + " references point") + " to a section this document does not have. Edit the marked text before finalising.",
  );
}
