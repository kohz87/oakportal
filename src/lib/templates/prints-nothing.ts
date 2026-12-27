import { hasWords } from "./has-words";
import { isBlankHtml } from "./is-blank-html";
import { isOakDocTemplate } from "./is-oak-doc-template";
import { isTiptapNode } from "./is-tiptap-node";

// Whether a template has nothing in it yet, as a new one before its first text is published. No document is made from it. One that starts with resolutions of its own has those.
export function printsNothing({ content, contentJson, resolutionPreset }: { content: string; contentJson: unknown; resolutionPreset: unknown }): boolean {
  if (resolutionPreset !== null || isOakDocTemplate(contentJson)) return false;
  return isTiptapNode(contentJson) ? !hasWords(contentJson) : isBlankHtml(content);
}
