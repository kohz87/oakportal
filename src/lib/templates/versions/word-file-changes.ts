import type { DetailChange } from "@/lib/diff/detail-change";
import { countNoun } from "@/lib/labels/count-noun";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { changeOf } from "./change-of";

// A Word template's file, when two versions have different ones: its name and its number of fields, and that it differs even when both
// are the same.
export function wordFileChanges(before: unknown, after: unknown): DetailChange[] {
  const old = readOakDocMetadata(before);
  const now = readOakDocMetadata(after);
  if (old?.sha256 === now?.sha256) return [];
  const describe = (file: typeof old) => (file ? file.fileName + ", " + countNoun(file.fieldTags.length, "field") : null);
  const [was, is] = [describe(old), describe(now)];
  return was === is ? [{ label: "Word file", before: was, after: is + " (a different file)" }] : changeOf("Word file", was, is);
}
