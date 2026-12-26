import { extractPlaceholders } from "../extract-placeholders";
import { isBlankBlock } from "../is-blank-block";
import { isTiptapNode } from "../is-tiptap-node";
import { templatePartialKeys } from "../template-partial-keys";

// The names of the sections a text prints. Its stored HTML counts only where it stands in for editor text that is not there or blank, as in print (render-template-html.ts).
export function sectionNamesIn(json: unknown, html: string): string[] {
  if (isTiptapNode(json) && !(json.content ?? []).every(isBlankBlock)) return templatePartialKeys(json);
  const text = html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&gt;/g, ">");
  return extractPlaceholders(text).flatMap((one) => (one.type === "partial" ? [one.key] : []));
}
