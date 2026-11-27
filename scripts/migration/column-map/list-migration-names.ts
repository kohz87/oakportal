import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// The migration names in an Oakcloud prisma/migrations folder: its sub-folders, sorted (Prisma applies and records them by name).
export function listMigrationNames(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => statSync(join(dir, name)).isDirectory())
    .sort();
}
