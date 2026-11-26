import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { TMP_DIR } from "./fixture-paths";

export const UPLOAD_ROOT = join(TMP_DIR, "uploads");

/** Writes bytes to .tmp/uploads/<storageKey> and returns the sha256 hex digest. */
export async function writeFixtureUpload(storageKey: string, bytes: Uint8Array): Promise<string> {
  if (storageKey.startsWith("/") || storageKey.includes("..")) {
    throw new Error("storage key must be a relative path inside the uploads folder");
  }
  const target = join(UPLOAD_ROOT, storageKey);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, bytes);
  return createHash("sha256").update(bytes).digest("hex");
}
