import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { StoredFile } from "@/generated/prisma/client";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildStorageKey } from "./build-storage-key";
import { getStorageProvider } from "./get-storage-provider";
import { storeFileSchema } from "./store-file-schema";

export interface StoreFileInput {
  name: string;
  mimeType: string;
  bytes: Uint8Array;
}

// Writes the bytes to storage, then records a StoredFile row for the workspace.
// If the row cannot be saved the stored bytes are removed again.
export async function storeFile(ctx: Ctx, input: StoreFileInput): Promise<StoredFile> {
  const valid = parseOrThrow(storeFileSchema, input);
  const id = newId();
  const provider = getStorageProvider();
  const storageKey = buildStorageKey(ctx.workspaceId, new Date(), id, valid.name);
  const sha256 = createHash("sha256").update(valid.bytes).digest("hex");
  await provider.put(storageKey, valid.bytes);
  try {
    return await getScopedDb(ctx).storedFile.create({
      data: {
        id,
        workspaceId: ctx.workspaceId, // Prisma's create type still requires it; the scoped client enforces the same value.
        storageKey,
        name: valid.name,
        mimeType: valid.mimeType,
        sizeBytes: valid.bytes.byteLength,
        sha256,
        provider: provider.id,
        createdById: ctx.userId,
      },
    });
  } catch (err) {
    await provider.remove(storageKey).catch(() => undefined);
    throw err;
  }
}
