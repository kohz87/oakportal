import { describeUnsupportedOakDocTags } from "@/lib/templates/oak-doc/describe-unsupported-oak-doc-tags";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { readWordTemplateFileState } from "./read-word-template-file-state";

// What a Word template needs that Oakportal cannot fill yet, read from the file itself (so partials and agreement slots show). Empty
// when it is ready, or when there is no usable file to read (the file's own problem is shown instead).
export async function checkWordTemplateNeeds(contentJson: unknown): Promise<string[]> {
  const file = await readWordTemplateFileState(contentJson);
  if (file.state !== "ready") return [];
  return describeUnsupportedOakDocTags((await scanOakDocFile(file.bytes).catch(() => null))?.unsupportedTags ?? []);
}
