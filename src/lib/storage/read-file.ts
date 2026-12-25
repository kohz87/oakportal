import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { getStorageProvider } from "./get-storage-provider";
import { StoredFileDamagedError } from "./stored-file-damaged-error";

// Reads a stored file for the active workspace only. Checks the checksum before returning the bytes.
export async function readStoredFile(ctx: Ctx, fileId: string) {
  const file = await getScopedDb(ctx).storedFile.findFirst({ where: { id: fileId } });
  if (!file) throw new NotFoundError("File not found");
  const provider = getStorageProvider();
  if (file.provider !== provider.id) {
    throw new Error("This file is kept with the " + file.provider + " provider, which is not available yet.");
  }
  const bytes = await provider.get(file.storageKey);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (sha256 !== file.sha256) throw new StoredFileDamagedError();
  return { file, bytes };
}
