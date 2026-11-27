import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { newId } from "@/lib/ids/new-id";
import { ValidationError } from "@/lib/errors";
import { streamUploadToPartFile } from "./stream-upload-to-part-file";
import { finalizePartFile } from "./finalize-part-file";
import { discardFile } from "./discard-file";
import { importStoredPath } from "./import-stored-path";
import { importsFolder } from "./imports-folder";
import { UploadRefusedError } from "./upload-refused-error";
import { uploadRefusalMessage } from "./upload-refusal-message";

export type StoredUpload = { id: string; storedPath: string; sizeBytes: number; sha256: string };

// Streams the body into imports/<id>.oakbackup and returns what was stored. A refused or broken body leaves no file.
export async function storeUploadBody(
  body: ReadableStream<Uint8Array>,
  maxBytes: number,
): Promise<StoredUpload> {
  const folder = importsFolder();
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const id = newId();
  const fileName = id + ".oakbackup";
  const partPath = join(folder, fileName + ".part");
  let digest: { sha256: string; sizeBytes: number };
  try {
    digest = await streamUploadToPartFile(body, partPath, maxBytes);
  } catch (err) {
    await discardFile(partPath);
    const reason = err instanceof UploadRefusedError ? err.reason : "stream";
    throw new ValidationError(uploadRefusalMessage(reason));
  }
  await finalizePartFile(partPath, join(folder, fileName));
  return { id, storedPath: importStoredPath(fileName), ...digest };
}
