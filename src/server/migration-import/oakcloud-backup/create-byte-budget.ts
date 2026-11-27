import { BackupImportError } from "./backup-import-error";

export interface ByteBudget {
  /** Counts bytes against the limit before they are written. Throws when the limit would be passed. */
  spend(bytes: bigint): void;
}

export function createByteBudget(limit: number): ByteBudget {
  const max = BigInt(limit);
  let used = BigInt(0);
  return {
    spend(bytes: bigint): void {
      if (used + bytes > max) throw new BackupImportError("The backup is larger than OAKCLOUD_IMPORT_MAX_BYTES allows");
      used += bytes;
    },
  };
}
