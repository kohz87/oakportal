import { assertFixtureEmpty } from "./lib/assert-fixture-empty";
import { assertFixtureUrl } from "./lib/assert-fixture-url";
import { countFixtureRows } from "./lib/count-fixture-rows";
import { FIXTURE_DB_NAME, readFixtureUrls } from "./lib/fixture-config";
import { openClient } from "./lib/open-client";
import { seedAudit } from "./seed/seed-audit";
import { seedBilling } from "./seed/seed-billing";
import { seedClientServices } from "./seed/seed-client-services";
import { seedCommunications } from "./seed/seed-communications";
import { seedCompanies } from "./seed/seed-companies";
import { seedCompanyRecords } from "./seed/seed-company-records";
import { seedContacts } from "./seed/seed-contacts";
import { seedDeadlines } from "./seed/seed-deadlines";
import { seedDocuments } from "./seed/seed-documents";
import { seedEsigning } from "./seed/seed-esigning";
import { seedEsigningExtras } from "./seed/seed-esigning-extras";
import { seedGenerationExtras } from "./seed/seed-generation-extras";
import { seedSetupConnectors } from "./seed/seed-setup-connectors";
import { seedSetupRoles } from "./seed/seed-setup-roles";
import { seedVaultExtras } from "./seed/seed-vault-extras";
import { seedForms } from "./seed/seed-forms";
import { seedGeneratedDocuments } from "./seed/seed-generated-documents";
import { seedIdentity } from "./seed/seed-identity";
import { seedRealImportCauses } from "./seed/seed-real-import-causes";
import { seedReviewCases } from "./seed/seed-review-cases";
import { seedServiceCatalog } from "./seed/seed-service-catalog";

/**
 * Seeds made-up Oakcloud-shaped data into oakcloud_fixture (127.0.0.1:5434).
 * Writes only into an empty fixture, in one transaction. Uploads go to .tmp/uploads.
 * Usage: npx tsx scripts/migration/fixture/seed-fixture.ts
 */
async function main(): Promise<void> {
  const { fixtureUrl } = readFixtureUrls();
  assertFixtureUrl(fixtureUrl);
  const client = await openClient(fixtureUrl);
  try {
    const db = await client.query<{ db: string }>("SELECT current_database() AS db");
    if (db.rows[0].db !== FIXTURE_DB_NAME) {
      throw new Error(`connected to the wrong database; expected ${FIXTURE_DB_NAME}`);
    }
    await assertFixtureEmpty(client);

    await client.query("BEGIN");
    try {
      await seedIdentity(client);
      await seedContacts(client);
      await seedCompanies(client);
      await seedDocuments(client);
      await seedCompanyRecords(client);
      await seedCommunications(client);
      await seedServiceCatalog(client);
      await seedClientServices(client);
      await seedDeadlines(client);
      await seedBilling(client);
      await seedGeneratedDocuments(client);
      await seedEsigning(client);
      await seedSetupRoles(client);
      await seedSetupConnectors(client);
      await seedVaultExtras(client);
      await seedGenerationExtras(client);
      await seedEsigningExtras(client);
      await seedForms(client);
      await seedAudit(client);
      await seedReviewCases(client);
      await seedRealImportCauses(client);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    }

    const counts = await countFixtureRows(client);
    const filled = counts.filter((c) => c.rows > 0);
    console.log(`oakcloud_fixture seeded: ${filled.length} tables with rows (${counts.length} tables total)`);
    for (const c of filled) console.log(`  ${c.table}: ${c.rows}`);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`seed-fixture failed: ${message}`);
  process.exitCode = 1;
});
