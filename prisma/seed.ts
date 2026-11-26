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
import type { Ctx } from "../src/lib/ctx/types";
import { makeSystemCtx } from "../src/lib/ctx/system-ctx";
import { countWorkRows } from "./seed-data/work/count-work-rows";
import { SEED_WORK_GRANTS } from "./seed-data/work/seed-work-grants";
import { seedBusinessCalendar } from "./seed-data/work/seed-business-calendar";
import { seedClientServices } from "./seed-data/work/seed-client-services";
import { seedDeadlineRules } from "./seed-data/work/seed-deadline-rules";
import { seedPipelines } from "./seed-data/work/seed-pipelines";
import { seedServiceCatalog } from "./seed-data/work/seed-service-catalog";
import { seedTasks } from "./seed-data/work/seed-tasks";
import { countDocumentRows } from "./seed-data/docs/count-document-rows";
import { seedDocuments } from "./seed-data/docs/seed-documents";
import { seedForms } from "./seed-data/forms/seed-forms";
import { seedEsigning } from "./seed-data/esigning/seed-esigning";
import { seedSystemAccounts } from "./seed-data/money/seed-system-accounts";
import { seedManualRates } from "./seed-data/money/seed-manual-rates";
import { seedBilling } from "./seed-data/billing/seed-billing";
import { SEED_BILLING_GRANTS } from "./seed-data/billing/seed-billing-grants";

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
    // One system ctx with explicit grants. Never spread it: a copy has no grants.
    const seedCtx = makeSystemCtx(oakId, "Oaktree seed", SEED_WORK_GRANTS);
    await seedClientServices(db, oakId, seedCtx);
    // Money: the standard chart in both workspaces (no sample data in demo), sample manual rates and billing for oaktree.
    await seedSystemAccounts(db, oakId);
    await seedSystemAccounts(db, workspaceIds.get("demo") ?? (() => { throw new Error("Seed bug: demo workspace missing"); })());
    await seedManualRates(db, oakId);
    await seedBilling(db, oakId, makeSystemCtx(oakId, "Oaktree seed", SEED_BILLING_GRANTS));
    await seedPipelines(db, oakId, seedCtx);
    await seedTasks(db, oakId, seedCtx);

    // Phase 3 sample data (oaktree only). Templates, batches and requests need a signed-in person, so this runs as the
    // Admin user with the Admin role's real permissions.
    const adminId = userIds.get("Mei Ling Tan");
    const adminRoleId = roleIds.get("oaktree:Admin");
    if (!adminId || !adminRoleId) throw new Error("Seed bug: the oaktree Admin user or role is missing");
    const docsCtx: Ctx = { userId: adminId, workspaceId: oakId, roleId: adminRoleId, actor: "person", channel: "portal", actorName: "Mei Ling Tan" };
    await seedDocuments(db, oakId, docsCtx);
    await seedForms(db, oakId, docsCtx);
    await seedEsigning(db, oakId, docsCtx);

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
    for (const line of await countDocumentRows(db, oakId)) console.log("  " + line + " (oaktree)");
    for (const [label, count] of [
      ["Form", await db.form.count({ where: { workspaceId: oakId } })],
      ["FormField", await db.formField.count({ where: { workspaceId: oakId } })],
      ["FormSubmission", await db.formSubmission.count({ where: { workspaceId: oakId } })],
      ["FormDraft", await db.formDraft.count({ where: { workspaceId: oakId } })],
      ["ChartOfAccount", await db.chartOfAccount.count({ where: { workspaceId: oakId } })],
      ["ExchangeRate", await db.exchangeRate.count({ where: { workspaceId: oakId } })],
      ["ClientServiceFeeLine", await db.clientServiceFeeLine.count({ where: { workspaceId: oakId } })],
      ["BillingOccurrence", await db.billingOccurrence.count({ where: { workspaceId: oakId } })],
      ["EsigningEnvelope", await db.esigningEnvelope.count({ where: { workspaceId: oakId } })],
      ["Proposal (FORM/BIZFILE)", await db.proposal.count({ where: { workspaceId: oakId, sourceKind: { in: ["FORM", "BIZFILE"] } } })],
    ] as const) {
      console.log("  " + label.padEnd(16) + " " + count + " (oaktree)");
    }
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
