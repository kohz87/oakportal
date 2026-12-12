import { LOCK_MAGIC } from "@/lib/backup/lock/lock-constants";
import type { UploadRefusalReason } from "./upload-refused-error";

// Why a file that does not start with the Oakcloud magic is refused: Oakportal's own locked backups start with their own
// magic, so the person is told where to restore; anything else is simply not an Oakcloud backup.
export function wrongMagicReason(head: Uint8Array): UploadRefusalReason {
  return Buffer.from(head.subarray(0, LOCK_MAGIC.length)).toString("latin1") === LOCK_MAGIC ? "oakportal-backup" : "magic";
}
