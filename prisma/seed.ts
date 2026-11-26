import "dotenv/config";
import { assertSafeSeedTarget } from "./seed-data/guard";
import { describeDatabaseTarget } from "./seed-data/describe-database-target";
import { requireEnv } from "./seed-data/env";
import { createSeedClient } from "./seed-data/client";
import { upsertWorkspaces } from "./seed-data/workspaces";
import { upsertRoles } from "./seed-data/roles";
import { upsertUsers } from "./seed-data/users";
import { countSeededRows } from "./seed-data/counts";
import { seedCompanies } from "./seed-data/crm/companies";
import { seedContacts } from "./seed-data/crm/contacts";
import { seedOfficers } from "./seed-data/crm/officers";
import { seedShareholders } from "./seed-data/crm/shareholders";
import { seedCommunications } from "./seed-data/crm/communications";
import { seedAcraEntities } from "./seed-data/crm/acra-entities";
import { makeSystemCtx } from "../src/lib/ctx/system-ctx";
import { countWorkRows } from "./seed-data/work/count-work-rows";
import { seedBusinessCalendar } from "./seed-data/work/seed-business-calendar";
import { seedClientServices } from "./seed-data/work/seed-client-services";
import { seedDeadlineRules } from "./seed-data/work/seed-deadline-rules";
import { seedPipelines } from "./seed-data/work/seed-pipelines";
import { seedServiceCatalog } from "./seed-data/work/seed-service-catalog";
import { seedTasks } from "./seed-data/work/seed-tasks";

// Fills the development database with made-up sample data. Safe to run repeatedly.
// Usage: SEED_PASSWORD=... npx tsx prisma/seed.ts
async function main(): Promise<void> {
  const databaseUrl = requireEnv("DATABASE_URL");
  assertSafeSeedTarget(databaseUrl);
  const seedPassword = requireEnv("SEED_PASSWORD");

  console.log(`Seeding ${describeDatabaseTarget(databaseUrl)}`);
  const { db, pool } = createSeedClient(databaseUrl);
  try {
    const workspaceIds = await upsertWorkspaces(db);
    const roleIds = await upsertRoles(db, workspaceIds);
    await upsertUsers(db, seedPassword, workspaceIds, roleIds);

    // CRM sample data goes into the first workspace only; the demo workspace stays empty so isolation is visible.
    const crmWorkspaceId = workspaceIds.get("oaktree");
    if (!crmWorkspaceId) throw new Error("Seed bug: oaktree workspace missing");
    const members = await db.membership.findMany({
      where: { workspaceId: crmWorkspaceId },
      select: { user: { select: { id: true, name: true } } },
    });
    const userIds = new Map(members.map((m) => [m.user.name, m.user.id]));
    await seedCompanies(db, crmWorkspaceId, userIds);
    await seedAcraEntities(db, crmWorkspaceId);
    await seedContacts(db, crmWorkspaceId);
    await seedOfficers(db, crmWorkspaceId);
    await seedShareholders(db, crmWorkspaceId);
    await seedCommunications(db, crmWorkspaceId);

    // Work sample data (oaktree only): calendar and rules first, then the catalog, services, pipelines and tasks.
    const oakId = crmWorkspaceId;
    await seedBusinessCalendar(db, oakId);
    await seedDeadlineRules(db, oakId);
    await seedServiceCatalog(db, oakId);
    await seedClientServices(db, oakId, makeSystemCtx);
    await seedPipelines(db, oakId, makeSystemCtx(oakId, "Oaktree seed"));
    await seedTasks(db, oakId, makeSystemCtx(oakId, "Oaktree seed"));

    const counts = await countSeededRows(db);
    console.log("Row counts after seed:");
    console.log(`  Workspace        ${counts.workspaces}`);
    console.log(`  Role             ${counts.roles}`);
    console.log(`  RolePermission   ${counts.rolePermissions}`);
    console.log(`  User             ${counts.users}`);
    console.log(`  Membership       ${counts.memberships}`);
    for (const [label, count] of [
      ["Company", await db.company.count({ where: { workspaceId: crmWorkspaceId } })],
      ["Contact", await db.contact.count({ where: { workspaceId: crmWorkspaceId } })],
      ["CompanyOfficer", await db.companyOfficer.count({ where: { workspaceId: crmWorkspaceId } })],
      ["CompanyShareholder", await db.companyShareholder.count({ where: { workspaceId: crmWorkspaceId } })],
      ["AcraEntity", await db.acraEntity.count({ where: { workspaceId: crmWorkspaceId } })],
      ["Communication", await db.communication.count({ where: { workspaceId: crmWorkspaceId } })],
    ] as const) {
      console.log("  " + label.padEnd(16) + " " + count + " (oaktree)");
    }
    for (const line of await countWorkRows(db, oakId)) console.log("  " + line + " (oaktree)");
    for (const [slug, n] of Object.entries(counts.permissionsByWorkspace)) {
      console.log(`  permissions in ${slug}: ${n}`);
    }
  } finally {
    await db.$disconnect();
    await pool.end();
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Seed failed: ${message}`);
  process.exitCode = 1;
});
