import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { scopeTextProblem } from "@/lib/templates/word-section/scope-text-problem";
import { readWordSection } from "@/server/templates/word-section/read-word-section";

export type ScopeText = { content: string; placeholders: unknown };

// What a section of the library, or a version of it, says as a scope of work: its text, or its Word file read as text. In words, why it cannot print as one.
export async function readLibraryScope(record: { content: string; contentJson: unknown; placeholders: unknown }): Promise<ScopeText | { problem: string }> {
  if (isOakDocTemplate(record.contentJson)) {
    const word = await readWordSection(record, true);
    return "problem" in word ? word : { content: word.content, placeholders: word.placeholders };
  }
  const problem = scopeTextProblem(record.content);
  return problem ? { problem } : { content: record.content, placeholders: record.placeholders };
}
