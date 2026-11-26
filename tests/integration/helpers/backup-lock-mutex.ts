import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The backup password is one row for the whole install, and test files run in parallel. A file that sets it, or that
// makes and reads backups, holds this mutex for the whole file so one file's lock never seals another file's backups.
// Returns the release function; call it in afterAll.
const DIR = join(tmpdir(), "oakportal-test-backup-lock-mutex");
const STALE_MS = 10 * 60_000;

export async function holdBackupLockMutex(): Promise<() => Promise<void>> {
  const started = Date.now();
  for (;;) {
    try {
      await mkdir(DIR);
      return () => rm(DIR, { recursive: true, force: true });
    } catch {
      if (Date.now() - started > STALE_MS) await rm(DIR, { recursive: true, force: true });
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
}
