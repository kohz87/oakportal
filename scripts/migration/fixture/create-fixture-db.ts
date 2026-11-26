import { applyFixtureSchema } from "./lib/apply-fixture-schema";
import { assertFixtureUrl } from "./lib/assert-fixture-url";
import { ensureFixtureDatabase } from "./lib/ensure-fixture-database";
import { readFixtureUrls } from "./lib/fixture-config";
import { generateSchemaSql } from "./lib/generate-schema-sql";
import { writeDiffInputs } from "./lib/write-prisma-diff-inputs";
import { fixturePublicTables } from "./lib/fixture-public-tables";

/**
 * Creates oakcloud_fixture on Oakportal's container (127.0.0.1:5434) and applies
 * Oakcloud's schema DDL, generated from a copy of schema.prisma.
 * Usage: npx tsx scripts/migration/fixture/create-fixture-db.ts [--reset]
 */
async function main(): Promise<void> {
  const reset = process.argv.includes("--reset");
  const { serverUrl, fixtureUrl } = readFixtureUrls();
  assertFixtureUrl(fixtureUrl);

  await ensureFixtureDatabase(serverUrl, reset);
  const existing = await fixturePublicTables(fixtureUrl);
  if (existing > 0) {
    console.log(`oakcloud_fixture already has ${existing} tables; schema not applied again (use --reset to rebuild)`);
    return;
  }

  const schemaCopy = await writeDiffInputs();
  const sql = await generateSchemaSql(schemaCopy);
  await applyFixtureSchema(fixtureUrl, sql);
  console.log(`oakcloud_fixture schema applied: ${await fixturePublicTables(fixtureUrl)} tables`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`create-fixture-db failed: ${message}`);
  process.exitCode = 1;
});
