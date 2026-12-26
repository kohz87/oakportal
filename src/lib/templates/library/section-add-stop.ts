import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { holdsWording } from "./holds-wording";
import { oldSectionText } from "./old-section-text";
import { scopeSignatureProblem } from "./scope-signature-problem";

/** Why a section can't go into a template yet: it is still a Word file, it holds only text from before the editor, it has no words at all (these would print nothing), or it is a scope of work with a place to sign. */
export type SectionAddStop = "word" | "older" | "empty" | "signed";

// Whether a section of the library can go into a template or a document as it is stored, or what stands in the way. isUsed: a service has it as its scope of work, whatever its kind.
export function sectionAddStop({ category, content, contentJson, isUsed }: { category: string; content: string; contentJson: unknown; isUsed: boolean }): SectionAddStop | null {
  if (isOakDocTemplate(contentJson)) return "word";
  if (oldSectionText({ content, contentJson }) !== null) return "older";
  if (!holdsWording(contentJson)) return "empty";
  return isTiptapNode(contentJson) && scopeSignatureProblem(contentJson, { category, isUsed }) !== null ? "signed" : null;
}
