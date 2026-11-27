import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";

// The password comes from E2E_OAKCLOUD_PASSWORD, or from backup-password.txt beside the backup file. It is never printed.
export async function readOakcloudPassword(backupPath) {
  if (process.env.E2E_OAKCLOUD_PASSWORD) return process.env.E2E_OAKCLOUD_PASSWORD;
  return (await readFile(join(dirname(backupPath), "backup-password.txt"), "utf8")).trim();
}
