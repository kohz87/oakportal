import "dotenv/config";
import { resolve } from "node:path";
import { openOakcloudBackup } from "@/server/migration-import/oakcloud-backup/open-oakcloud-backup";
import { readPassword } from "../../backup/read-password";
import { createBackupSourcePort } from "../migrate/source/backup/backup-source-port";
import { loadTargetClient } from "../migrate/target/target-client";
import { restoreDroppedErrorText } from "./lib/restore-dropped-error-text";
import { restoreDroppedFormat } from "./lib/restore-dropped-format";
import { restoreDroppedRun } from "./lib/restore-dropped-run";
import { parseRestoreDroppedArgs } from "./restore-dropped-args";

// Adds the questions linked to a list, and the notes on a contact, that the first Oakcloud import skipped (it copied the
// lists and the contacts after them). Reads the same .oakbackup the import read. Only adds rows; never changes one that is there.
// Usage: npx tsx scripts/migration/repair/restore-dropped-rows.ts --backup <file.oakbackup> --workspace <slug> --dry-run
//        npx tsx scripts/migration/repair/restore-dropped-rows.ts --backup <file.oakbackup> --workspace <slug> --yes
// Run the preview first, take a database backup, then run with --yes. The backup password is typed at the prompt.
// Do NOT re-run the whole import instead: that overwrites everything edited in Oakportal since (docs/migration/RUNBOOK.md, section 6).
async function main(): Promise<void> {
  const options = parseRestoreDroppedArgs(process.argv.slice(2));
  const password = await readPassword("Backup password: ");
  if (password === "") throw new Error("No password was typed.");
  const db = await loadTargetClient();
  const handle = await openOakcloudBackup(resolve(options.backup), password, {});
  const source = createBackupSourcePort(handle);
  try {
    const report = await restoreDroppedRun(db, { workspaceSlug: options.workspaceSlug, dryRun: options.dryRun, source });
    for (const line of restoreDroppedFormat(report)) console.log(line);
  } finally {
    await source.close();
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(restoreDroppedErrorText(err));
  process.exitCode = 1;
});
