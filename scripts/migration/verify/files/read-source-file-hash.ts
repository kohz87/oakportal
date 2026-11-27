import type { SourceFilesPort } from "../../migrate/source/source-port";
import { MAX_STORED_FILE_BYTES } from "@/lib/storage/store-file-schema";
import { sha256Hex } from "../../migrate/transform/storage-id";

export interface SourceFileHash {
  sha256: string;
  size: number;
}

// SHA-256 and size of a source file read through the files port. Null when the file is missing, unsafe or too large.
export async function readSourceFileHash(files: SourceFilesPort, key: string): Promise<SourceFileHash | null> {
  const bytes = await files.readFile(key, MAX_STORED_FILE_BYTES);
  if (bytes === null) return null;
  return { sha256: sha256Hex(bytes), size: bytes.byteLength };
}
