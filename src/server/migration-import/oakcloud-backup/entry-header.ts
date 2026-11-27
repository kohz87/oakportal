import { BackupImportError } from "./backup-import-error";
import { MAX_ENTRY_NAME_BYTES } from "./constants";

export interface EntryHeader {
  name: string;
  size: bigint;
  /** Bytes the header itself takes up in the stream. */
  length: number;
}

// Header of one entry in the decompressed stream: name length (u32 BE), name, data length (u64 BE). Null when more bytes are needed.
export function parseEntryHeader(buffer: Buffer): EntryHeader | null {
  if (buffer.length < 4) return null;
  const nameLength = buffer.readUInt32BE(0);
  if (nameLength === 0) throw new BackupImportError("The backup file is damaged");
  if (nameLength > MAX_ENTRY_NAME_BYTES) throw new BackupImportError("The backup contains a file name that is too long");
  const length = 4 + nameLength + 8;
  if (buffer.length < length) return null;
  const nameBytes = buffer.subarray(4, 4 + nameLength);
  const name = nameBytes.toString("utf8");
  if (!Buffer.from(name, "utf8").equals(nameBytes)) throw new BackupImportError("The backup contains an unsafe file name");
  return { name, size: buffer.readBigUInt64BE(4 + nameLength), length };
}
