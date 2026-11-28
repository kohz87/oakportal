import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { assertCanResumeCompany } from "@/server/intake/assert-can-resume-company";
import { ENDED_PAUSE_SUFFIX } from "@/server/companies/terminal-company-status";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

let withUpdate: Awaited<ReturnType<typeof makeVaultUser>>;
let without: Awaited<ReturnType<typeof makeVaultUser>>;

async function seedEndedCompany(u: Awaited<ReturnType<typeof makeVaultUser>>) {
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId: u.workspaceId, code: "FAM_" + suffix, name: "Corporate secretarial" } });
  const variant = await db.serviceVariant.create({ data: { workspaceId: u.workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual", serviceCadence: "ANNUALLY" } });
  await db.company.update({ where: { id: u.company.id }, data: { status: "STRUCK_OFF" } });
  const service = await db.clientService.create({
    data: { workspaceId: u.workspaceId, companyId: u.company.id, serviceVariantId: variant.id, familyName: "Corporate Secretarial", serviceName: "Corporate Secretarial Services", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2028-01-01"), status: "PAUSED", billingDisposition: "CONFIGURED" },
  });
  await db.auditLog.create({
    data: { workspaceId: u.workspaceId, actorType: "PERSON", actorName: "Mei Ling Tan", channel: "PORTAL", action: "CLIENT_SERVICE_PAUSED", resource: "services", resourceId: service.id, summary: "Paused Corporate Secretarial Services" + ENDED_PAUSE_SUFFIX },
  });
}

const live = [{ id: "f1", fieldKey: "company.status", incomingValue: "LIVE" }];

beforeAll(async () => {
  withUpdate = await makeVaultUser("resume-ok", [["services", "UPDATE"], ["companies", "UPDATE"]]);
  without = await makeVaultUser("resume-no", [["companies", "UPDATE"]]);
  await seedEndedCompany(withUpdate);
  await seedEndedCompany(without);
});
afterAll(async () => {
  await deleteTestWorkspace(db, withUpdate.workspaceId);
  await deleteTestWorkspace(db, without.workspaceId);
});

describe("assertCanResumeCompany", () => {
  it("refuses up front when resuming paused services needs services:update the approver lacks", async () => {
    await expect(assertCanResumeCompany(without.ctx, without.company.id, live as never)).rejects.toThrow(PermissionError);
  });
  it("lets an approver with services:update through", async () => {
    await expect(assertCanResumeCompany(withUpdate.ctx, withUpdate.company.id, live as never)).resolves.toBeUndefined();
  });
  it("ignores changes that do not move the company back to live", async () => {
    await expect(assertCanResumeCompany(without.ctx, without.company.id, [{ id: "f2", fieldKey: "company.name", incomingValue: "X" }] as never)).resolves.toBeUndefined();
  });
});
