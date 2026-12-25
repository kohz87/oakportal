#!/usr/bin/env node
// Opens a locked Oakportal backup offline, with its password alone (no database, no ENCRYPTION_KEY).
// Usage:  npx tsx scripts/backup/decrypt-backup.ts <locked-file.oakbackup> <output.tar.gz>
// The password is typed at the prompt, or piped on stdin. It is never accepted as an argument.
// The output is the plain gzip archive, which any tar tool can read. It is taken away again when the password turns out to be wrong.
import { createWriteStream } from "node:fs";
import { open, rm } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { deriveKeyEncryptionKey } from "../../src/lib/backup/lock/derive-key-encryption-key";
import { isLockedBackup } from "../../src/lib/backup/lock/is-locked-backup";
import { openLockedStream } from "../../src/lib/backup/lock/open-locked-stream";
import { parseLockHeader } from "../../src/lib/backup/lock/parse-lock-header";
import { readLockStart } from "../../src/lib/backup/lock/read-lock-start";
import { parseDecryptArgs } from "./parse-decrypt-args";
import { readPassword } from "./read-password";

async function main(): Promise<void> {
  const { input, output } = parseDecryptArgs(process.argv.slice(2));
  const locked = await open(input, "r");
  try {
    const start = await readLockStart(locked);
    if (!isLockedBackup(start)) throw new Error("This file is not locked. It can be used as it is, without this tool.");
    const password = await readPassword("Backup password: ");
    if (password === "") throw new Error("No password was typed.");
    const header = parseLockHeader(start);
    const kek = await deriveKeyEncryptionKey(password, header.lockSalt, header.kdf);
    // Exclusive create: an existing file is never overwritten, and only a file made here is removed.
    const out = await open(output, "wx", 0o600);
    try {
      await pipeline(openLockedStream(locked, kek), createWriteStream(output, { fd: out }));
    } catch (err) {
      await rm(output, { force: true });
      throw err;
    }
  } finally {
    await locked.close();
  }
  process.stderr.write("Opened. Wrote " + output + "\n");
}

main().catch((err: unknown) => {
  process.stderr.write("Could not open the backup: " + (err instanceof Error ? err.message : "unknown error") + "\n");
  process.exitCode = 1;
});
