import type { PrismaClient } from "../../../src/generated/prisma/client";
import { makeSystemCtx } from "../../../src/lib/ctx/system-ctx";
import { seedBusinessCalendar } from "../../../prisma/seed-data/work/seed-business-calendar";
import { seedDeadlineRules } from "../../../prisma/seed-data/work/seed-deadline-rules";
import { seedPipelines } from "../../../prisma/seed-data/work/seed-pipelines";
import { seedServiceCatalog } from "../../../prisma/seed-data/work/seed-service-catalog";
import { SEED_WORK_GRANTS } from "../../../prisma/seed-data/work/seed-work-grants";
import { seedSystemAccounts } from "../../../prisma/seed-data/money/seed-system-accounts";
import { countStarterRows } from "./count-starter-rows";
import { SETUP_ACTOR_NAME, writeSetupAudit } from "./write-setup-audit";

// Adds the standard Singapore reference data to a workspace: the business calendar with the MOM public holidays, the four
// reviewed deadline rules, the service catalogue, the default pipelines and the standard chart of accounts. It adds no clients,
// templates or sample people. Every step is create-only, so it can be re-run: it adds what is missing (matched on code, slug,
// date or name) and never renames, resets, restores or un-archives a row the firm changed, deleted or archived. The setup audit
// row is written only when something was added.
export async function applyStarterSet(db: PrismaClient, workspaceId: string): Promise<string[]> {
  const before = await countStarterRows(db, workspaceId);
  await seedBusinessCalendar(db, workspaceId);
  await seedDeadlineRules(db, workspaceId);
  await seedServiceCatalog(db, workspaceId);
  await seedSystemAccounts(db, workspaceId);
  await seedPipelines(db, workspaceId, makeSystemCtx(workspaceId, SETUP_ACTOR_NAME, SEED_WORK_GRANTS));
  const added = (await countStarterRows(db, workspaceId)).some((n, i) => n !== before[i]);
  const [families, variants, rules, holidays, accounts, pipelines] = await Promise.all([
    db.serviceFamily.count({ where: { workspaceId } }),
    db.serviceVariant.count({ where: { workspaceId } }),
    db.deadlineRule.count({ where: { workspaceId } }),
    db.businessHoliday.count({ where: { workspaceId } }),
    db.chartOfAccount.count({ where: { workspaceId } }),
    db.taskPipeline.count({ where: { workspaceId, deletedAt: null } }),
  ]);
  if (added) {
    await db.$transaction((tx) =>
      writeSetupAudit(tx, {
        workspaceId,
        action: "SETUP_STARTER_SET_APPLIED",
        resource: "workspace",
        resourceId: workspaceId,
        summary: "Singapore starter set added by the first-admin setup",
      }),
    );
  }
  return [
    "Business calendar: Singapore, with " + holidays + " public holidays",
    "Deadline rules: " + rules,
    "Service catalogue: " + families + " families, " + variants + " variants",
    "Chart of accounts: " + accounts + " accounts",
    "Pipelines: " + pipelines,
  ];
}
