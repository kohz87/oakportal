import "dotenv/config";
import { loadTargetClient } from "../migrate/target/target-client";
import { listJsonColumns } from "./list-json-columns";
import { parseRepairArgs } from "./parse-repair-args";
import { scrubJsonColumn } from "./scrub-json-column";

// One-off repair for a workspace that was imported before JSON columns were scrubbed: removes ID-number keys and masks
// NRIC/FIN-shaped strings in every JSON column the migration copies, in place. Contact ID numbers (encrypted columns) are not touched.
// Usage: npx tsx scripts/migration/repair/scrub-imported-json.ts --workspace <slug> --dry-run
//        npx tsx scripts/migration/repair/scrub-imported-json.ts --workspace <slug> --yes
// It prints counts only (table.column: rows looked at, rows changed), never a value, and never the database address. It is safe to repeat.
async function main(): Promise<void> {
  const options = parseRepairArgs(process.argv.slice(2));
  const db = await loadTargetClient();
  try {
    const workspace = await db.workspace.findUnique({ where: { slug: options.workspaceSlug }, select: { id: true } });
    if (workspace === null) throw new Error("No workspace has that slug.");
    console.log((options.dryRun ? "Dry run: nothing is changed. " : "") + "Scrubbing JSON columns of workspace " + options.workspaceSlug + " (" + workspace.id + ")");
    let scannedTotal = 0;
    let changedTotal = 0;
    for (const target of await listJsonColumns(db)) {
      const { scanned, changed } = await scrubJsonColumn(db, workspace.id, target, options.dryRun);
      scannedTotal += scanned;
      changedTotal += changed;
      if (changed > 0) console.log("  " + target.table + "." + target.column + ": " + changed + " of " + scanned + " row(s) " + (options.dryRun ? "would change" : "changed"));
    }
    console.log("Looked at " + scannedTotal + " JSON value(s); " + changedTotal + (options.dryRun ? " would change." : " changed."));
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : "Repair failed");
  process.exitCode = 1;
});
