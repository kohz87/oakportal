import type { PrismaClient } from "@/generated/prisma/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { sha256Hex } from "../../migrate/transform/storage-id";
import type { Finding } from "../types";
import type { SourceFileHash } from "./read-source-file-hash";

// Checks one StoredFile against its source file: the row (workspace, SHA-256, size) and the bytes the storage provider
// holds for its key, hashed again here. Only hashes are reported.
export async function checkStoredFile(
  db: PrismaClient,
  workspaceId: string,
  table: string,
  rowId: string,
  field: string,
  storedId: string,
  source: SourceFileHash,
): Promise<Finding[]> {
  const make = (kind: Finding["kind"], target: string | null, note: string): Finding => ({
    table,
    id: rowId,
    field,
    kind,
    source: source.sha256,
    target,
    note: note + " (file " + storedId + ")",
  });
  const stored = await db.storedFile.findUnique({
    where: { id: storedId },
    select: { workspaceId: true, storageKey: true, sha256: true, sizeBytes: true },
  });
  if (!stored) return [make("file", null, "StoredFile row is missing")];
  const findings: Finding[] = [];
  if (stored.workspaceId !== workspaceId) findings.push(make("file", null, "StoredFile belongs to another workspace"));
  if (stored.sha256 !== source.sha256) findings.push(make("mismatch", stored.sha256, "StoredFile sha256 differs from the source file"));
  if (Number(stored.sizeBytes) !== source.size) findings.push(make("mismatch", String(stored.sizeBytes), "StoredFile size differs from the source file"));
  let bytes: Uint8Array | null = null;
  try {
    bytes = await getStorageProvider().get(stored.storageKey);
  } catch {
    bytes = null;
  }
  if (bytes === null) findings.push(make("file", null, "stored bytes are not readable"));
  else if (sha256Hex(bytes) !== source.sha256) findings.push(make("mismatch", sha256Hex(bytes), "stored bytes differ from the source file"));
  return findings;
}
