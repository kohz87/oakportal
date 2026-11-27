import { BackupImportError } from "./backup-import-error";
import { FILE_ENTRY_PREFIX, MANIFEST_ENTRY, TABLE_ENTRY_PREFIX, TABLE_ENTRY_SUFFIX } from "./constants";
import { splitSafePath } from "./split-safe-path";

const TABLE_NAME = /^[A-Za-z0-9_]{1,128}$/;

// Only three kinds of entry exist: the manifest, db/<table>.jsonl and files/<key>. Anything else is refused.
export function checkEntryName(name: string): string[] {
  const segments = splitSafePath(name);
  if (name === MANIFEST_ENTRY) return segments;
  if (name.startsWith(TABLE_ENTRY_PREFIX) && name.endsWith(TABLE_ENTRY_SUFFIX)) {
    const table = name.slice(TABLE_ENTRY_PREFIX.length, name.length - TABLE_ENTRY_SUFFIX.length);
    if (TABLE_NAME.test(table)) return segments;
  }
  if (name.startsWith(FILE_ENTRY_PREFIX) && name.length > FILE_ENTRY_PREFIX.length) return segments;
  throw new BackupImportError("The backup contains an unexpected entry");
}
