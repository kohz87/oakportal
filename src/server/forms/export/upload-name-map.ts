import type { AttachmentRow } from "@/server/forms/responses/load-attachment-rows";

// The download name of each file, keyed by both its upload id and its file id, so an answer holding either id reads as the name.
export function uploadNameMap(files: readonly AttachmentRow[], names: ReadonlyMap<string, string>): Map<string, string> {
  const map = new Map<string, string>();
  for (const file of files) {
    const name = names.get(file.uploadId) ?? file.name;
    map.set(file.uploadId, name);
    map.set(file.fileId, name);
  }
  return map;
}
