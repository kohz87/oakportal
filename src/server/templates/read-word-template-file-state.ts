import { createHash } from "node:crypto";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { isMissingFileError } from "@/lib/storage/is-missing-file-error";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { wordFileCache } from "./word-file-cache";

export type WordTemplateFileState = { state: "ready"; bytes: Uint8Array } | { state: "missing" } | { state: "mismatch" } | { state: "unread" };

// The Word file of an Oakcloud Word template, read from storage and checked against the checksum recorded with it. "missing": no
// usable record, or the file is not in storage. "mismatch": the file is there but is not the one recorded (a changed or damaged file
// is never used). "unread": the disk did not give it just now, so nobody knows; it is no lost file, and nothing may be offered in its place. A bad result also clears the list cache for the file, so lists stop saying it is ready.
export async function readWordTemplateFileState(contentJson: unknown): Promise<WordTemplateFileState> {
  const metadata = readOakDocMetadata(contentJson);
  if (!metadata) return { state: "missing" };
  const forget = <T extends WordTemplateFileState>(state: T): T => {
    wordFileCache.delete(metadata.storageKey + ":" + metadata.sha256);
    return state;
  };
  try {
    const bytes = await getStorageProvider().get(metadata.storageKey);
    return createHash("sha256").update(bytes).digest("hex") === metadata.sha256 ? { state: "ready", bytes } : forget({ state: "mismatch" });
  } catch (err) {
    if (isMissingFileError(err)) return forget({ state: "missing" });
    logUnexpectedError("reading a Word file", err);
    return forget({ state: "unread" });
  }
}
