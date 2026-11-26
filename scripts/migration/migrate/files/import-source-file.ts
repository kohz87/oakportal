import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { buildStorageKey } from "@/lib/storage/build-storage-key";
import { assertSafeKey } from "@/lib/storage/assert-safe-key";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { MAX_STORED_FILE_BYTES } from "@/lib/storage/store-file-schema";
import type { MigrationContext } from "../context/types";
import type { FileRule, SourceRow } from "../engine/types";
import { refreshStoredFile } from "./refresh-stored-file";
import { migratedId, sha256Hex } from "../transform/storage-id";

export interface ImportedFile {
  id: string;
  sha256: string;
  size: number;
}

// Copies one Oakcloud file into Oakportal storage. Returns the StoredFile id and the SHA-256 of the bytes, or null when
// the file cannot be copied. The id comes from the workspace and the source path, so a re-run finds the file it stored
// before and does not store it twice. A dry run reads the file and reports, but writes nothing.
export async function importSourceFile(ctx: MigrationContext, rule: FileRule, row: SourceRow): Promise<ImportedFile | null> {
  const key = row[rule.key];
  if (typeof key !== "string" || key === "" || ctx.uploadsDir === null) return null;
  try {
    assertSafeKey(key);
  } catch {
    return null;
  }
  const id = migratedId(ctx.workspaceId, "file:" + key);
  const path = join(ctx.uploadsDir, key);
  const info = await stat(path).catch(() => null);
  if (!info || !info.isFile() || info.size > MAX_STORED_FILE_BYTES) return null;
  const bytes = new Uint8Array(await readFile(path));
  const sha256 = sha256Hex(bytes);
  const size = bytes.byteLength;
  if (ctx.dryRun) return { id, sha256, size };

  const existing = await ctx.target.storedFile.findFirst({
    where: { id },
    select: { id: true, workspaceId: true, storageKey: true, sha256: true, sizeBytes: true },
  });
  if (existing) {
    if (existing.workspaceId !== ctx.workspaceId) return null;
    await refreshStoredFile(ctx.target, existing, bytes, sha256);
    return { id, sha256, size };
  }

  const name = String(row[rule.name] ?? "").trim().slice(0, 255) || "file";
  const declared = rule.mime ? String(row[rule.mime] ?? "").trim() : "";
  const mimeType = (declared || rule.mimeDefault || "application/octet-stream").slice(0, 255);
  const createdAt = row.createdAt instanceof Date ? row.createdAt : new Date();
  const storageKey = buildStorageKey(ctx.workspaceId, createdAt, id, name);
  const provider = getStorageProvider();
  if (!(await provider.exists(storageKey))) await provider.put(storageKey, bytes);
  try {
    await ctx.target.storedFile.create({
      data: {
        id,
        workspaceId: ctx.workspaceId,
        storageKey,
        name,
        mimeType,
        sizeBytes: bytes.byteLength,
        sha256,
        provider: provider.id,
      },
    });
  } catch {
    // The row that needed the file is reported as skipped by the caller.
    return null;
  }
  return { id, sha256, size };
}
