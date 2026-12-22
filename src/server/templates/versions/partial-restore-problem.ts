import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";

// Why an old version of a standard clause cannot be published again, or null when it can. The same rule as publishing: live wording is
// never replaced by nothing, and a clause that came from Oakcloud as a Word file cannot be filled in.
export function partialRestoreProblem(version: { content: string; contentJson: unknown }): string | null {
  if (!isTiptapNode(version.contentJson)) return "This version is a Word file from Oakcloud, so it can't be restored.";
  return isBlankHtml(version.content) ? "This version is empty, so it can't be restored." : null;
}
