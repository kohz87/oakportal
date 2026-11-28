import type { Contact } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Settles the ID number of a merge. Sources are soft-deleted, but the unique index (workspace, type, hash) still covers
// deleted rows, so every source's ID columns are cleared. If the master has no ID number, it takes the first source's.
// Returns true when the master took an ID number from a source.
export async function mergeContactIdNumber(tx: ScopedTx, master: Contact, sources: readonly Contact[]): Promise<boolean> {
  const donor = master.idNumberEncrypted === null ? sources.find((source) => source.idNumberEncrypted !== null) : undefined;
  const withIds = sources.filter((source) => source.idNumberEncrypted !== null || source.idNumberHash !== null || source.identificationType !== null);
  // Clear first, so the master can take the same type and hash without hitting the unique index.
  if (withIds.length > 0) {
    await tx.contact.updateMany({
      where: { id: { in: withIds.map((source) => source.id) } },
      data: { identificationType: null, idNumberEncrypted: null, idNumberPrefix: null, idNumberLast4: null, idNumberHash: null },
    });
  }
  if (!donor) return false;
  await tx.contact.update({
    where: { id: master.id },
    data: {
      identificationType: donor.identificationType,
      idNumberEncrypted: donor.idNumberEncrypted,
      idNumberPrefix: donor.idNumberPrefix,
      idNumberLast4: donor.idNumberLast4,
      idNumberHash: donor.idNumberHash,
    },
  });
  return true;
}
