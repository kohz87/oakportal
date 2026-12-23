import type { FieldControl } from "@/lib/templates/oak-doc/list-field-controls";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";

// Every place a Word template's file prints a company field, with how it prints there and on what conditions. A file that cannot be read
// prints nothing.
export async function readWordRecordFields(contentJson: unknown): Promise<FieldControl[]> {
  const file = await readWordTemplateFileState(contentJson);
  const scan = file.state === "ready" ? await scanOakDocFile(file.bytes).catch(() => null) : null;
  return (scan?.controls ?? []).filter(({ tag }) => tag.startsWith("company."));
}
