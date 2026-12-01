import { createHash } from "node:crypto";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { wordFileCache } from "./word-file-cache";

export type WordTemplateFileState = { state: "ready"; bytes: Uint8Array } | { state: "missing" } | { state: "mismatch" };

// The Word file of an Oakcloud Word template, read from storage and checked against the checksum recorded with it. "missing": no
// usable record, or the file is not in storage. "mismatch": the file is there but is not the one recorded (a changed or damaged file
// is never used). A bad result also clears the list cache for the file, so lists stop saying it is ready.
export async function readWordTemplateFileState(contentJson: unknown): Promise<WordTemplateFileState> {
  const metadata = readOakDocMetadata(contentJson);
  if (!metadata) return { state: "missing" };
  const bytes = await getStorageProvider().get(metadata.storageKey).catch(() => null);
  const state = !bytes ? "missing" : createHash("sha256").update(bytes).digest("hex") === metadata.sha256 ? "ready" : "mismatch";
  if (state !== "ready") wordFileCache.delete(metadata.storageKey + ":" + metadata.sha256);
  return bytes && state === "ready" ? { state, bytes } : { state: state === "ready" ? "missing" : state };
}
