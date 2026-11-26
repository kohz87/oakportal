import { LOCKED_BACKUP_MIME_TYPE } from "./lock-constants";

// A locked backup is stored with its own mime type, so the file can be told apart without reading its bytes.
export function isLockedMimeType(mimeType: string | null): boolean {
  return mimeType === LOCKED_BACKUP_MIME_TYPE;
}
