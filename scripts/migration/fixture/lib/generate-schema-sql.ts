import { execFile } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { APP_DIR, TMP_DIR } from "./fixture-paths";

const run = promisify(execFile);

/**
 * Generates the full CREATE script from the schema copy with prisma migrate diff.
 * No database is involved (--from-empty). Output goes to a file, not stdout,
 * so Prisma's config banner cannot end up in the SQL.
 */
export async function generateSchemaSql(schemaCopy: string): Promise<string> {
  const outPath = join(TMP_DIR, "oakcloud-schema.sql");
  await rm(outPath, { force: true });
  await run(
    "npx",
    ["prisma", "migrate", "diff", "--from-empty", "--to-schema", schemaCopy, "--script", "-o", outPath],
    { cwd: APP_DIR, maxBuffer: 16 * 1024 * 1024 },
  );
  const sql = await readFile(outPath, "utf8");
  if (!sql.includes('CREATE TABLE "tenants"')) {
    throw new Error("generated SQL does not create the tenants table; check the schema copy");
  }
  return sql;
}
