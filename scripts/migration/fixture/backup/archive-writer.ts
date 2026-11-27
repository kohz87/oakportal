import { appendFileSync, createWriteStream, writeFileSync } from "node:fs";
import { createCipheriv, randomBytes, scryptSync } from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import {
  BACKUP_FORMAT_VERSION,
  BACKUP_MAGIC,
  IV_BYTES,
  KEY_BYTES,
  SALT_BYTES,
  SCRYPT_OPTIONS,
  TAG_BYTES,
} from "@/server/migration-import/oakcloud-backup/constants";
import type { ArchiveEntry } from "./archive-entry";
import { entryChunks } from "./entry-chunks";

// Writes an .oakbackup in Oakcloud's layout: magic, version, salt, IV, then AES-256-GCM over gzip of the entries, then the tag.
// Test and fixture use only. The header is written first; the cipher is fed by the gzip stream and its tag appended at the end.
export async function writeOakcloudArchive(filePath: string, password: string, entries: ArchiveEntry[]): Promise<void> {
  const salt = randomBytes(SALT_BYTES);
  const iv = randomBytes(IV_BYTES);
  const key = scryptSync(password, salt, KEY_BYTES, SCRYPT_OPTIONS);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
  writeFileSync(filePath, Buffer.concat([BACKUP_MAGIC, Buffer.from([BACKUP_FORMAT_VERSION]), salt, iv]));
  await pipeline(
    Readable.from(entryChunks(entries)),
    createGzip({ level: 6 }),
    cipher,
    createWriteStream(filePath, { flags: "a" }),
  );
  appendFileSync(filePath, cipher.getAuthTag());
}
