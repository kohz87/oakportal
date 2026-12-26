import { WORD_FILE_UNREAD } from "@/lib/templates/word-template-notes";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readWordTemplateFileState } from "../read-word-template-file-state";

// Why an old version of a section cannot be published again, or null when it can. The same rule as publishing: live wording is never replaced by nothing. A version that is a Word file from
// Oakcloud can come back while its file is here, which undoes Convert.
export async function partialRestoreProblem(version: { content: string; contentJson: unknown }): Promise<string | null> {
  if (isOakDocTemplate(version.contentJson)) {
    const { state } = await readWordTemplateFileState(version.contentJson);
    if (state === "unread") return WORD_FILE_UNREAD;
    return state === "ready" ? null : "This version is a Word file from Oakcloud that is not on this server, so it can't be restored.";
  }
  if (!isTiptapNode(version.contentJson)) return "This version holds only older text from Oakcloud, so it can't be restored.";
  return isBlankHtml(version.content) ? "This version is empty, so it can't be restored." : null;
}
