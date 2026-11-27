import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildColumnMap } from "./build-column-map";
import { listMigrationNames } from "./list-migration-names";
import { renderColumnMap } from "./render-column-map";
import { renderKnownMigrations } from "./render-known-migrations";

// Regenerates the backup source's column map and its list of known Oakcloud migrations from Oakcloud's Prisma folder.
// Usage: npx tsx scripts/migration/column-map/generate-column-map.ts <path to Oakcloud's prisma folder>
// Reads schema.prisma and the names in migrations/ only. It never connects to a database and never runs Oakcloud's code.
function main(): void {
  const prismaDir = process.argv[2] ? resolve(process.argv[2]) : null;
  if (prismaDir === null) throw new Error("Give the path to Oakcloud's prisma folder");
  const out = join(process.cwd(), "scripts/migration/migrate/source/backup");
  const map = buildColumnMap(readFileSync(join(prismaDir, "schema.prisma"), "utf8"));
  const names = listMigrationNames(join(prismaDir, "migrations"));
  writeFileSync(join(out, "source-column-types.ts"), renderColumnMap(map));
  writeFileSync(join(out, "known-oakcloud-migrations.ts"), renderKnownMigrations(names));
  console.log("tables: " + Object.keys(map).length + ", migrations: " + names.length);
}

try {
  main();
} catch (error) {
  console.error("generate-column-map failed: " + (error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
}
