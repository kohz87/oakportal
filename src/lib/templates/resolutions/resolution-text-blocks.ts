import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { resolutionParagraphs } from "@/lib/templates/oak-doc/resolution-paragraphs";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";

// Wording of its own as paragraphs that look like the one its place in the template has: a blank line starts a paragraph, a single one a line.
export function resolutionTextBlocks(body: string, like: TiptapNode): TiptapNode[] {
  const marks = like.content?.find((node) => node.type === "text")?.marks?.filter((mark) => mark.type !== FIELD_LOOK);
  const looks = marks?.length ? { marks } : {};
  return resolutionParagraphs(body).map((lines) => ({
    ...like,
    content: lines.flatMap((line, at): TiptapNode[] => [...(at > 0 ? [{ type: "hardBreak" }] : []), ...(line === "" ? [] : [{ type: "text", text: line, ...looks }])]),
  }));
}
