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
});
