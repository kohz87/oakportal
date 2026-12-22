import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isSectionNode } from "./is-section-node";
import type { SectionNode } from "./sectioned-doc-schema";

// The sections of a template, in order. An empty list means the template is one piece that always prints.
export function listSections(doc: TiptapNode): SectionNode[] {
  return (doc.content ?? []).filter(isSectionNode);
}
