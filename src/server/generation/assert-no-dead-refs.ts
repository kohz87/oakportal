import { ConflictError } from "@/lib/errors";
import { deadRefsText } from "@/lib/templates/numbering/dead-refs-text";
import { findDeadRefs } from "@/lib/templates/numbering/find-dead-refs";
import { isWordDocument } from "./is-word-document";

// A document whose text still shows a reference to a section it does not have cannot be finalised. The text itself is read, so the block goes as
// soon as a person mends the sentence, and comes back with an older version. Word documents have no such references.
export function assertNoDeadRefs(doc: { id: string; content: string; contentJson: unknown; metadata: unknown }): void {
  const problem = isWordDocument(doc) ? "" : deadRefsText(findDeadRefs(doc.content));
  if (problem) throw new ConflictError(problem);
}
