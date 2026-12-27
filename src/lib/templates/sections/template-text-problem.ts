import { strayLinksProblem } from "@/lib/templates/gone/stray-links-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { findTemplateDocProblem } from "./find-template-doc-problem";

// Why the text of a template can't be printed or published, in words, or null. The server refuses it with the same words, so the page can say it before it asks, and stop saying it once it is put right.
export function templateTextProblem(doc: TiptapNode): string | null {
  return findTemplateDocProblem(doc) ?? strayLinksProblem(doc);
}
