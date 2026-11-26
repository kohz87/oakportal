#!/usr/bin/env node
// Opens a locked Oakportal backup offline, with its password alone (no database, no ENCRYPTION_KEY).
// Usage:  npx tsx scripts/backup/decrypt-backup.ts <locked-file.oakbackup> <output.tar.gz>
// The password is typed at the prompt, or piped on stdin. It is never accepted as an argument.
// The output is the plain gzip archive, which the restore preview and any tar tool can read.
import { readFile, writeFile } from "node:fs/promises";
import { isLockedBackup } from "../../src/lib/backup/lock/is-locked-backup";
import { openLockedBackupWithPassword } from "../../src/lib/backup/lock/open-locked-backup-with-password";
import { parseDecryptArgs } from "./parse-decrypt-args";
import { readPassword } from "./read-password";

async function main(): Promise<void> {
  const { input, output } = parseDecryptArgs(process.argv.slice(2));
  const bytes = new Uint8Array(await readFile(input));
  if (!isLockedBackup(bytes)) throw new Error("This file is not locked. It can be used as it is, without this tool.");
  const password = await readPassword("Backup password: ");
  if (password === "") throw new Error("No password was typed.");
  const plain = await openLockedBackupWithPassword(bytes, password);
  await writeFile(output, plain, { flag: "wx", mode: 0o600 });
  process.stderr.write("Opened. Wrote " + output + "\n");
}

main().catch((err: unknown) => {
  process.stderr.write("Could not open the backup: " + (err instanceof Error ? err.message : "unknown error") + "\n");
  process.exitCode = 1;
});
