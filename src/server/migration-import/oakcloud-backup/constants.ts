// Fixed values of Oakcloud's .oakbackup layout (src/services/backup/full/archive.ts and types.ts).
export const BACKUP_MAGIC = Buffer.from("OAKBAK01", "ascii");
export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_FORMAT = "oakcloud-full-backup";
export const SALT_BYTES = 16;
export const IV_BYTES = 12;
export const TAG_BYTES = 16;
export const KEY_BYTES = 32;
export const HEADER_BYTES = BACKUP_MAGIC.length + 1 + SALT_BYTES + IV_BYTES;
// Oakcloud writes no scrypt parameters into the file, so these are fixed and nothing else is accepted.
export const SCRYPT_OPTIONS = { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const MANIFEST_ENTRY = "manifest.json";
export const TABLE_ENTRY_PREFIX = "db/";
export const TABLE_ENTRY_SUFFIX = ".jsonl";
export const FILE_ENTRY_PREFIX = "files/";
// Oakcloud rejects entry names longer than this (src/services/backup/full/archive.ts), so the reader does the same.
export const MAX_ENTRY_NAME_BYTES = 4096;
export const MAX_MANIFEST_BYTES = 256 * 1024 * 1024;
export const SECRET_PLAIN_PREFIX = "oakcloud-plain:";
