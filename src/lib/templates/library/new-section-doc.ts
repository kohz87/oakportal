import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { kindOfCategory } from "./kind-of-category";

// Where the words of a numbered item start, in points: under its heading, past its number.
const PAST_NUMBER = 36;

// The wording a new section starts with: one paragraph for each line typed. A numbered resolution has its name in capitals above them, which is what stands beside its number, and its words
// start under that name.
export function newSectionDoc({ name, category, wording }: { name: string; category: string; wording: string }): TiptapNode {
  const lines = wording.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const isNumbered = kindOfCategory(category) === "resolution";
  const paragraph = (text: string, attrs = {}): TiptapNode => ({ type: "paragraph", attrs: { textAlign: "justify", ...attrs }, content: [{ type: "text", text }] });
  const content = [...(isNumbered ? [paragraph(name.trim().toUpperCase())] : []), ...lines.map((line) => paragraph(line, isNumbered ? { look: { left: PAST_NUMBER } } : {}))];
  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}
