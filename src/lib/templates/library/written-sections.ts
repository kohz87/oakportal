import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { splitRepeated } from "@/lib/templates/sections/parts/split-repeated";
import type { NewSectionValues } from "./new-section-values";
import { writtenSection } from "./written-section";

// The pieces of a section written in a template. A numbered one that prints for each person is its heading, one line that prints once, and its words, also while nobody has typed any.
export function writtenSections(values: NewSectionValues, id: string): SectionNode[] {
  const node = writtenSection(values, id);
  if (values.signs || !values.repeat) return [node];
  const isBare = node.attrs.numbered && node.content?.length === 1;
  return splitRepeated({ ...node, attrs: { ...node.attrs, repeat: values.repeat }, content: [...(node.content ?? []), ...(isBare ? [{ type: "paragraph" }] : [])] }, 1);
}
