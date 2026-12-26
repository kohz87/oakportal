import { blockText } from "@/lib/templates/block-text";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { kindOfCategory } from "./kind-of-category";
import { newSectionDoc } from "./new-section-doc";

const MAX_HEADING = 200;

// What "Add section" keeps of a new section: its wording, and for a numbered resolution the heading beside it (TemplatePartial.header), never in it: a list of resolutions prints the heading
// by itself, so one in the wording would print twice. A heading typed over the wording is taken for that one.
export function newLibrarySection(input: { name: string; category: string; wording: string }): { header: string | null; doc: TiptapNode } {
  const doc = newSectionDoc(input);
  if (kindOfCategory(input.category) !== "resolution") return { header: null, doc };
  const [heading, ...words] = doc.content ?? [];
  const header = blockText(heading!);
  const own = words[0] && blockText(words[0]).toUpperCase() === header ? words.slice(1) : words;
  return { header: header.slice(0, MAX_HEADING), doc: { ...doc, content: own.length > 0 ? own : [{ type: "paragraph" }] } };
}
