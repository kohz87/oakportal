import { TAG_BYTES } from "@/lib/backup/lock/lock-constants";
import { openBackupSeal } from "@/server/backups/lock/open-backup-seal";

// Locks bytes held in memory with the current backup password, as a new backup is; unchanged when none is set.
export async function sealBackupBytes(plain: Uint8Array): Promise<{ bytes: Uint8Array; locked: boolean }> {
  const seal = await openBackupSeal();
  if (!seal) return { bytes: plain, locked: false };
  const body = Buffer.concat([seal.cipher.update(plain), seal.cipher.final()]);
  const tag = seal.cipher.getAuthTag();
  if (tag.length !== TAG_BYTES) throw new Error("Unexpected tag length.");
  return { bytes: new Uint8Array(Buffer.concat([seal.header, tag, body])), locked: true };
}
