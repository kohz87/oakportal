import { collectTextBlocks } from "@/lib/templates/collect-text-blocks";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";

// Whether a template has any text at all, whichever of its sections are on.
export function hasTemplateText({ contentJson, content }: { contentJson: unknown; content: string }): boolean {
  return (isTiptapNode(contentJson) && collectTextBlocks(contentJson).some((text) => text.trim() !== "")) || !isBlankHtml(content);
}
