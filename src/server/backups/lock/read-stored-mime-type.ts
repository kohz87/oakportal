import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The mime type of a stored file, read from its metadata row only (the bytes are not read).
export async function readStoredMimeType(ctx: Ctx, fileId: string): Promise<string | null> {
  const row = await getScopedDb(ctx).storedFile.findFirst({ where: { id: fileId }, select: { mimeType: true } });
  return row?.mimeType ?? null;
}
