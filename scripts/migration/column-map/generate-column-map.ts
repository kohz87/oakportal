import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildColumnMap } from "./build-column-map";
import { countUnparsedUpdates } from "./find-unparsed-updates";
import { listMigrationNames } from "./list-migration-names";
import { readMigrationChanges } from "./read-migration-changes";
import { renderColumnMap } from "./render-column-map";
import { renderKnownMigrations } from "./render-known-migrations";
import { renderMigrationChanges } from "./render-migration-changes";

// Regenerates the backup source's column map, its list of known Oakcloud migrations and what each one changes from Oakcloud's Prisma folder.
// Usage: npx tsx scripts/migration/column-map/generate-column-map.ts <path to Oakcloud's prisma folder>
// Reads schema.prisma, the names in migrations/ and each migration.sql (as text) only. It never connects to a database and never runs Oakcloud's code.
function main(): void {
  const prismaDir = process.argv[2] ? resolve(process.argv[2]) : null;
  if (prismaDir === null) throw new Error("Give the path to Oakcloud's prisma folder");
  const out = join(process.cwd(), "scripts/migration/migrate/source/backup");
  const map = buildColumnMap(readFileSync(join(prismaDir, "schema.prisma"), "utf8"));
  const names = listMigrationNames(join(prismaDir, "migrations"));
  writeFileSync(join(out, "source-column-types.ts"), renderColumnMap(map));
  writeFileSync(join(out, "known-oakcloud-migrations.ts"), renderKnownMigrations(names));
  const changes = readMigrationChanges(join(prismaDir, "migrations"), names);
  writeFileSync(join(out, "migration-changes.ts"), renderMigrationChanges(changes));
  // An UPDATE the detection cannot read (inside a DO block, say) could hide a backfilled column: list it for a person to check.
  for (const name of names) {
    const file = join(prismaDir, "migrations", name, "migration.sql");
    if (existsSync(file) && countUnparsedUpdates(readFileSync(file, "utf8")) > 0) console.warn("REVIEW: " + name + " has an UPDATE the backfill detection did not read");
  }
  console.log("tables: " + Object.keys(map).length + ", migrations: " + names.length);
}

try {
  main();
} catch (error) {
  console.error("generate-column-map failed: " + (error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
}
