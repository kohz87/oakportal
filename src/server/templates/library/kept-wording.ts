import { ValidationError } from "@/lib/errors";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { holdsWording } from "@/lib/templates/library/holds-wording";
import { oldSectionText } from "@/lib/templates/library/old-section-text";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The wording of a section that a save without one keeps: the draft's, else the published. A section whose words are not kept as editor text is refused, with what to do: it would be saved
// without them. A draft without words does not hide them: the page of such a section once opened empty, and saved that.
export function keptWording(draft: { contentJson: unknown } | null, published: { content: string; contentJson: unknown }): TiptapNode {
  const drafted = isTiptapNode(draft?.contentJson) ? readLetter(draft.contentJson) : null;
  if (drafted && holdsWording(drafted)) return drafted;
  const text = oldSectionText(published);
  if (isOakDocTemplate(published.contentJson)) throw new ValidationError("This section is still a Word file from Oakcloud, so it can't be changed here yet. Convert it, or write its wording here, and then publish it.");
  if (text !== null) throw new ValidationError("This section holds only older text. Open it in Setup › Templates › Sections and publish it from there, so that its words are kept.");
  if (drafted) return drafted;
  return isTiptapNode(published.contentJson) ? readLetter(published.contentJson) : EMPTY_TEMPLATE_DOC;
}
