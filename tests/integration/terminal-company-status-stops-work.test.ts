import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { PermissionError } from "@/lib/errors";
import { updateCompany } from "@/server/companies/update-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { makeVaultUser } from "./helpers/make-vault-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
afterAll(() => undefined);

async function setUp(label: string) {
  const staff = await makeVaultUser(label, [["companies", "UPDATE"], ["vault", "UPDATE"], ["services", "UPDATE"]]);
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId: staff.workspaceId, code: "FAM_" + suffix, name: "Corporate secretarial" } });
  const variant = await db.serviceVariant.create({
    data: { workspaceId: staff.workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual compliance", serviceCadence: "ANNUALLY" },
  });
  const base = {
    workspaceId: staff.workspaceId, companyId: staff.company.id, serviceVariantId: variant.id, familyName: "Corporate Secretarial",
    serviceCadence: "ANNUALLY" as const, startDate: dayKeyToDbDate("2026-01-01"), billingDisposition: "NOT_REQUIRED" as const,
  };
  const active = await db.clientService.create({ data: { ...base, serviceName: "Kopi Lane annual filing", status: "ACTIVE" } });
  const byHand = await db.clientService.create({ data: { ...base, serviceName: "Harbourline paused by Mei Ling", status: "PAUSED" } });
  const request = await db.clientRequest.create({
    data: { workspaceId: staff.workspaceId, companyId: staff.company.id, status: "REQUEST_PENDING", title: "Year-end papers", publicTokenHash: "hash-" + suffix, createdById: staff.userId, message: "Year-end papers." },
  });
  return { staff, active, byHand, request };
}

describe("a company moving into a terminal status stops its work", () => {
  it("pauses active services and cancels requests, then resumes only those services when live again", async () => {
    const s = await setUp("terminal-status");
    await updateCompany(s.staff.ctx, { companyId: s.staff.company.id, status: "STRUCK_OFF" });
    expect((await db.clientService.findUniqueOrThrow({ where: { id: s.active.id } })).status).toBe("PAUSED");
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: s.request.id } })).status).toBe("REQUEST_CANCELLED");
    await updateCompany(s.staff.ctx, { companyId: s.staff.company.id, status: "LIVE" });
    expect((await db.clientService.findUniqueOrThrow({ where: { id: s.active.id } })).status).toBe("ACTIVE");
    expect((await db.clientService.findUniqueOrThrow({ where: { id: s.byHand.id } })).status).toBe("PAUSED");
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });

  it("leaves a non-terminal status change alone", async () => {
    const s = await setUp("terminal-winding");
    await updateCompany(s.staff.ctx, { companyId: s.staff.company.id, status: "WINDING_UP" });
    expect((await db.clientService.findUniqueOrThrow({ where: { id: s.active.id } })).status).toBe("ACTIVE");
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });

  it("refuses, changing nothing, when the person cannot pause services", async () => {
    const s = await setUp("terminal-noperm");
    const role = await makeRole(s.staff.workspaceId, [["companies", "UPDATE"], ["vault", "UPDATE"]]);
    const user = await makeUser({ name: "Daniel Ong" });
    await makeMembership(user.id, s.staff.workspaceId, role.id);
    const limited = personCtx(user.id, s.staff.workspaceId, role.id);
    await expect(updateCompany(limited, { companyId: s.staff.company.id, status: "DISSOLVED" })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.company.findUniqueOrThrow({ where: { id: s.staff.company.id } })).status).not.toBe("DISSOLVED");
    expect((await db.clientService.findUniqueOrThrow({ where: { id: s.active.id } })).status).toBe("ACTIVE");
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });
});
