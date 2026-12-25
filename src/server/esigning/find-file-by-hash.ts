import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The stored PDF of this workspace with this SHA-256 fingerprint, or null. Two files with one fingerprint hold the same bytes, so any of them will do.
export async function findFileByHash(ctx: Ctx, sha256: string): Promise<string | null> {
  const file = await getScopedDb(ctx).storedFile.findFirst({ where: { sha256, mimeType: "application/pdf" }, orderBy: { createdAt: "desc" }, select: { id: true } });
  return file?.id ?? null;
}
