import "dotenv/config";
import { join } from "node:path";
import { readPassword } from "../../backup/read-password";
import { parseImportArgs } from "./cli/parse-import-args";
import { didImportFail } from "./import/did-import-fail";
import { printImportSummary } from "./import/print-import-summary";
import { writeImportReport } from "./import/write-import-report";
import { runOakcloudImport } from "./run-oakcloud-import";
import { loadTargetClient } from "./target/target-client";

// Usage: npx tsx scripts/migration/migrate/import-backup.ts --backup <file.oakbackup> [--dry-run]
// Imports every workspace in an Oakcloud full backup into the app's DATABASE_URL, then verifies each one. A dry run writes nothing.
// The backup password is typed at the prompt (no echo) or piped on stdin. It is never an argument or an environment variable.
async function main(): Promise<void> {
  const options = parseImportArgs(process.argv.slice(2));
  const password = await readPassword("Backup password: ");
  if (password === "") throw new Error("No password was typed.");
  try {
    const report = await runOakcloudImport({
      backupPath: options.backup,
      password,
      dryRun: options.dryRun,
      onProgress: (p) => {
        if (p.phase === "extract" && p.done === 0) console.log("Opening the backup...");
      },
    });
    printImportSummary(report);
    console.log("Report: " + (await writeImportReport(join(process.cwd(), "scripts/migration/reports"), report)));
    process.exitCode = didImportFail(report) ? 1 : 0;
  } finally {
    await (await loadTargetClient()).$disconnect();
  }
}

main().catch((err: unknown) => {
  // Messages name the rule or the setting, never the password, a path inside the backup or a row value.
  console.error(err instanceof Error ? err.message : "Import failed");
  process.exitCode = 1;
});
