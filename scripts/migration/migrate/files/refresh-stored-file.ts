import type { PrismaClient } from "@/generated/prisma/client";
import { sha256Hex } from "../transform/storage-id";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

export interface ExistingStoredFile {
  id: string;
  storageKey: string;
  sha256: string | null;
  sizeBytes: number;
}

// Brings a StoredFile row from an earlier run in line with the source bytes: refreshes the hash and size when they
// differ and puts the bytes back when storage lacks them or holds other bytes. Never creates a second row or a second copy.
export async function refreshStoredFile(
  target: PrismaClient,
  existing: ExistingStoredFile,
  bytes: Uint8Array,
  sha256: string,
): Promise<void> {
  if (existing.sha256 !== sha256 || existing.sizeBytes !== bytes.byteLength) {
    await target.storedFile.update({ where: { id: existing.id }, data: { sha256, sizeBytes: bytes.byteLength } });
  }
  const provider = getStorageProvider();
  const current = (await provider.exists(existing.storageKey)) ? await provider.get(existing.storageKey) : null;
  if (current === null || sha256Hex(current) !== sha256) await provider.put(existing.storageKey, bytes);
}
