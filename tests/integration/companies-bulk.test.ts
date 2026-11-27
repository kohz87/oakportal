import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { bulkArchiveCompanies } from "@/server/companies/bulk-archive-companies";
import { bulkAssignCompanyOwner } from "@/server/companies/bulk-assign-company-owner";
import { bulkSetCompanyStage } from "@/server/companies/bulk-set-company-stage";
import { createCompany } from "@/server/companies/create-company";
import { listCompanies } from "@/server/companies/list-companies";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const FULL: [string, PermissionAction][] = [
  ["companies", "READ"],
  ["companies", "CREATE"],
  ["companies", "UPDATE"],
  ["companies", "DELETE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = FULL) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

describe("companies bulk actions", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("sets owner and stage on several companies, with one audit entry each", async () => {
    const { ws, user, ctx } = await tenant("co-bulk");
    const a = await createCompany(ctx, { uen: "202699001K", name: "Kopi Lane Holdings" });
    const b = await createCompany(ctx, { uen: "202699002K", name: "Harbourline Logistics" });
    const owner = await bulkAssignCompanyOwner(ctx, { companyIds: [a.id, b.id], ownerUserId: user.id });
    expect(owner).toEqual({ done: 2, skipped: 0 });
    const staged = await bulkSetCompanyStage(ctx, { companyIds: [a.id, b.id], stage: "ACTIVE" });
    expect(staged.done).toBe(2);
    const listed = await listCompanies(ctx, {});
    expect(listed.rows.every((row) => row.stage === "ACTIVE" && row.ownerName === "Mei Ling Tan")).toBe(true);
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "COMPANY_OWNER_CHANGED" } })).toBe(2);
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "COMPANY_STAGE_CHANGED" } })).toBe(2);
  });

  it("archives several companies and skips one that is already archived", async () => {
    const { ws, ctx } = await tenant("co-bulk-archive");
    const a = await createCompany(ctx, { uen: "202699001K", name: "Kopi Lane Holdings" });
    const b = await createCompany(ctx, { uen: "202699002K", name: "Harbourline Logistics" });
    expect(await bulkArchiveCompanies(ctx, { companyIds: [a.id] })).toEqual({ done: 1, skipped: 0 });
    expect(await bulkArchiveCompanies(ctx, { companyIds: [a.id, b.id] })).toEqual({ done: 1, skipped: 1 });
    expect((await listCompanies(ctx, {})).rows).toHaveLength(0);
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "COMPANY_DELETED" } })).toBe(2);
  });

  it("refuses a person without the permission", async () => {
    const { ctx: admin } = await tenant("co-bulk-admin");
    const company = await createCompany(admin, { uen: "202699001K", name: "Kopi Lane Holdings" });
    const { ctx: reader } = await tenant("co-bulk-reader", [["companies", "READ"]]);
    await expect(bulkArchiveCompanies(reader, { companyIds: [company.id] })).rejects.toBeInstanceOf(PermissionError);
    await expect(bulkSetCompanyStage(reader, { companyIds: [company.id], stage: "ACTIVE" })).rejects.toBeInstanceOf(PermissionError);
  });
});
