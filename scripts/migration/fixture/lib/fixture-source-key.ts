import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { TMP_DIR } from "./fixture-paths";

export const SOURCE_KEY_FILE = join(TMP_DIR, "source-encryption-key");

/**
 * The made-up stand-in for Oakcloud's ENCRYPTION_KEY, kept in the git-ignored .tmp folder. It is created on first use.
 * Run the migrator against the fixture with SOURCE_ENCRYPTION_KEY set to this file's content. It is never a real key.
 */
export async function readFixtureSourceKey(): Promise<string> {
  try {
    const existing = (await readFile(SOURCE_KEY_FILE, "utf8")).trim();
    if (existing.length >= 32) return existing;
  } catch {
    // Not created yet.
  }
  const created = randomBytes(24).toString("hex");
  await mkdir(TMP_DIR, { recursive: true });
  await writeFile(SOURCE_KEY_FILE, created + "\n", { mode: 0o600 });
  return created;
}
