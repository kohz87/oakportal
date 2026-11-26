import type { MigrationContext } from "../../migrate/context/types";
import type { SourceRow, TableSpec } from "../../migrate/engine/types";
import { readSourceFileHash } from "./read-source-file-hash";

// The reason the migrator would skip this row for a required file that is missing or refused, or null when all required
// files are there. With no uploads folder nothing can be decided, so null (the file is reported as not checked).
export async function requiredFileProblem(ctx: MigrationContext, spec: TableSpec, row: SourceRow): Promise<string | null> {
  if (ctx.uploadsDir === null) return null;
  for (const rule of spec.files ?? []) {
    if (!rule.required) continue;
    const key = row[rule.key];
    const found = typeof key === "string" && key !== "" ? await readSourceFileHash(ctx.uploadsDir, key) : null;
    if (found === null) return "required file for " + rule.to + " is missing or refused";
  }
  return null;
}
