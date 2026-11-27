import "./load-test-env";
import { afterEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { applyStarterSet } from "../../scripts/setup/lib/apply-starter-set";
import { setupFirstAdmin } from "../../scripts/setup/lib/setup-first-admin";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const TIMEOUT = 60_000;
const workspaceIds: string[] = [];
const userIds: string[] = [];

afterEach(async () => {
  for (const id of workspaceIds.splice(0)) await deleteTestWorkspace(db, id);
  for (const id of userIds.splice(0)) await db.user.deleteMany({ where: { id } });
});

describe("applyStarterSet", () => {
  it("adds the Singapore reference data once, and again changes nothing", async () => {
    const suffix = uniqueSuffix().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
    const admin = await setupFirstAdmin(
      db,
      {
        workspaceName: "Harbourline Logistics Test " + suffix,
        workspaceSlug: "test-starter-" + suffix,
        email: "admin." + suffix + "@starter-test.example",
        name: "Mei Ling Tan",
        allowExisting: true,
      },
      async () => ({ password: "Brand-New-Passphrase-99", generated: false }),
    );
    workspaceIds.push(admin.workspaceId);
    userIds.push(admin.userId);
    const count = async () => ({
      families: await db.serviceFamily.count({ where: { workspaceId: admin.workspaceId } }),
      rules: await db.deadlineRule.count({ where: { workspaceId: admin.workspaceId } }),
      calendars: await db.businessCalendar.count({ where: { workspaceId: admin.workspaceId } }),
      accounts: await db.chartOfAccount.count({ where: { workspaceId: admin.workspaceId } }),
      pipelines: await db.taskPipeline.count({ where: { workspaceId: admin.workspaceId } }),
      companies: await db.company.count({ where: { workspaceId: admin.workspaceId } }),
      templates: await db.documentTemplate.count({ where: { workspaceId: admin.workspaceId } }),
    });
    const lines = await applyStarterSet(db, admin.workspaceId);
    const first = await count();
    expect(lines.length).toBe(5);
    expect(first.families).toBeGreaterThan(0);
    expect(first.rules).toBe(4);
    expect(first.calendars).toBe(1);
    expect(first.accounts).toBeGreaterThan(0);
    expect(first.pipelines).toBeGreaterThan(0);
    expect(first.companies).toBe(0);
    expect(first.templates).toBe(0);
    await applyStarterSet(db, admin.workspaceId);
    expect(await count()).toEqual(first);
  }, TIMEOUT);

  it("a re-run after the firm edited and deleted rows changes nothing and brings nothing back", async () => {
    const suffix = uniqueSuffix().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
    const admin = await setupFirstAdmin(
      db,
      {
        workspaceName: "Kopi Lane Holdings Test " + suffix,
        workspaceSlug: "test-starter-rerun-" + suffix,
        email: "admin." + suffix + "@starter-rerun.example",
        name: "Mei Ling Tan",
        allowExisting: true,
      },
      async () => ({ password: "Brand-New-Passphrase-99", generated: false }),
    );
    workspaceIds.push(admin.workspaceId);
    userIds.push(admin.userId);
    const where = { workspaceId: admin.workspaceId };
    await applyStarterSet(db, admin.workspaceId);

    const family = await db.serviceFamily.findFirstOrThrow({ where, orderBy: { code: "asc" } });
    const variant = await db.serviceVariant.findFirstOrThrow({ where, orderBy: { code: "asc" } });
    const link = await db.serviceVariantDeadlineRule.findFirstOrThrow({ where });
    const [deletedAccount, renamedAccount] = await db.chartOfAccount.findMany({ where, orderBy: { code: "asc" }, take: 2 });
    const holiday = await db.businessHoliday.findFirstOrThrow({ where });
    const pipeline = await db.taskPipeline.findFirstOrThrow({ where });
    const archivedAt = new Date("2026-01-05T00:00:00Z");
    await db.serviceFamily.update({ where: { id: family.id }, data: { name: "Harbourline renamed family", displayOrder: 99 } });
    await db.serviceVariant.update({ where: { id: variant.id }, data: { name: "Harbourline renamed variant", isActive: false } });
    await db.serviceVariantDeadlineRule.update({ where: { id: link.id }, data: { archivedAt, displayOrder: 7 } });
    await db.chartOfAccount.update({ where: { id: deletedAccount!.id }, data: { deletedAt: archivedAt, status: "INACTIVE" } });
    await db.chartOfAccount.update({ where: { id: renamedAccount!.id }, data: { name: "Kopi Lane renamed account" } });
    await db.businessHoliday.update({ where: { id: holiday.id }, data: { name: "Kopi Lane day off" } });
    await db.taskPipeline.update({ where: { id: pipeline.id }, data: { deletedAt: archivedAt } });
    const snapshot = async () => ({
      families: await db.serviceFamily.findMany({ where, orderBy: { id: "asc" } }),
      variants: await db.serviceVariant.findMany({ where, orderBy: { id: "asc" } }),
      links: await db.serviceVariantDeadlineRule.findMany({ where, orderBy: { id: "asc" } }),
      accounts: await db.chartOfAccount.findMany({ where, orderBy: { id: "asc" } }),
      holidays: await db.businessHoliday.findMany({ where, orderBy: { id: "asc" } }),
      pipelines: await db.taskPipeline.findMany({ where, orderBy: { id: "asc" } }),
      rules: await db.deadlineRule.findMany({ where, orderBy: { id: "asc" } }),
      audits: await db.auditLog.count({ where: { ...where, action: "SETUP_STARTER_SET_APPLIED" } }),
    });
    const edited = await snapshot();
    await applyStarterSet(db, admin.workspaceId);
    expect(await snapshot()).toEqual(edited);
  }, TIMEOUT);
});
