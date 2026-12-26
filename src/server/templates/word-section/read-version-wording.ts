import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { readWordSection } from "./read-word-section";

// The wording of a kept version of a section, to compare it: a version that is a Word file from Oakcloud is read from its file, since its text is only a notice.
export async function readVersionWording(version: { content: string; contentJson: unknown; placeholders: unknown }): Promise<string> {
  if (!isOakDocTemplate(version.contentJson)) return version.content;
  const section = await readWordSection(version, false);
  return "problem" in section ? "<p>This version is a Word file from Oakcloud. Its wording can't be shown here.</p>" : section.content;
}
