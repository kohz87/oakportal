import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Made-up default for the fixture backup. It is only ever written into the git-ignored .tmp folder.
export const DEFAULT_FIXTURE_BACKUP_PASSWORD = "fixture-backup-password-madeup-0001";

// FIXTURE_BACKUP_PASSWORD wins. Otherwise the default is kept in tmpDir/backup-password.txt (created on first use).
export function resolveBackupPassword(env: Record<string, string | undefined>, tmpDir: string): string {
  const fromEnv = env.FIXTURE_BACKUP_PASSWORD;
  if (fromEnv !== undefined && fromEnv !== "") return fromEnv;
  const file = join(tmpDir, "backup-password.txt");
  if (!existsSync(file)) {
    mkdirSync(tmpDir, { recursive: true });
    writeFileSync(file, DEFAULT_FIXTURE_BACKUP_PASSWORD + "\n", { mode: 0o600 });
  }
  return readFileSync(file, "utf8").trim();
}
