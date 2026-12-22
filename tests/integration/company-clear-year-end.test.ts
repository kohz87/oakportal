import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { readCompanyScope } from "@/app/(staff)/_shared/read-company-scope";
import { companyProfileApplier } from "@/server/intake/appliers/company-profile-applier";
import { getCompany } from "@/server/companies/get-company";
import { listCompanies } from "@/server/companies/list-companies";
import { updateCompany } from "@/server/companies/update-company";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ cookieCompanyId: null as string | null }));
vi.mock("@/app/(staff)/_shared/read-shell-cookies", () => ({ readShellCookies: async () => ({ companyId: mocks.cookieCompanyId }) }));

const workspaces: string[] = [];

async function tenant(label: string, extra: [string, PermissionAction][] = []) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"], ...extra]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

async function company(workspaceId: string, uen: string, name: string, withYearEnd = true) {
  return db.company.create({
    data: {
      workspaceId, uen, name, entityType: "PRIVATE_LIMITED", status: "LIVE",
      ...(withYearEnd ? { financialYearEndDay: 31, financialYearEndMonth: 12 } : {}),
    },
  });
}

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("clearing a financial year end", () => {
  it("is refused without a reason (blank counts as none) and nothing changes", async () => {
    const { ctx, ws } = await tenant("fye-clear-none");
    const co = await company(ws.id, "202699301K", "Kopi Lane Holdings");
    await expect(updateCompany(ctx, { companyId: co.id, financialYearEndDay: null, financialYearEndMonth: null }))
      .rejects.toMatchObject({ fieldErrors: { fyeClearReason: [expect.any(String)] } });
    await expect(updateCompany(ctx, { companyId: co.id, financialYearEndDay: null, financialYearEndMonth: null, fyeClearReason: "  " }))
      .rejects.toMatchObject({ fieldErrors: { fyeClearReason: [expect.any(String)] } });
    const row = await db.company.findUniqueOrThrow({ where: { id: co.id } });
    expect([row.financialYearEndDay, row.financialYearEndMonth]).toEqual([31, 12]);
  });

  it("refuses a reason that is too short or too long", async () => {
    const { ctx, ws } = await tenant("fye-clear-len");
    const co = await company(ws.id, "202699302K", "Kopi Lane Holdings");
    for (const fyeClearReason of ["abcd", "x".repeat(201)]) {
      await expect(updateCompany(ctx, { companyId: co.id, financialYearEndDay: null, financialYearEndMonth: null, fyeClearReason }))
        .rejects.toMatchObject({ fieldErrors: { fyeClearReason: [expect.any(String)] } });
    }
  });

  it("clears with a reason and stores the reason in the audit entry", async () => {
    const { ctx, ws } = await tenant("fye-clear-ok");
    const co = await company(ws.id, "202699303K", "Kopi Lane Holdings");
    await updateCompany(ctx, { companyId: co.id, financialYearEndDay: null, financialYearEndMonth: null, fyeClearReason: "  Entered on the wrong company  " });
    const row = await db.company.findUniqueOrThrow({ where: { id: co.id } });
    expect([row.financialYearEndDay, row.financialYearEndMonth]).toEqual([null, null]);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, action: "COMPANY_UPDATED" } });
    expect(audit.after).toMatchObject({ fyeClearReason: "Entered on the wrong company" });
  });

  it("needs no reason when the company had no year end, or when other fields change", async () => {
    const { ctx, ws } = await tenant("fye-clear-free");
    const bare = await company(ws.id, "202699304K", "Kopi Lane Holdings", false);
    await updateCompany(ctx, { companyId: bare.id, financialYearEndDay: null, financialYearEndMonth: null });
    const set = await company(ws.id, "202699305K", "Teh Tarik Trading");
    await updateCompany(ctx, { companyId: set.id, name: "Teh Tarik Trading Pte. Ltd." });
    const row = await db.company.findUniqueOrThrow({ where: { id: set.id } });
    expect(row.financialYearEndMonth).toBe(12);
  });
});

describe("company verification and scope filter", () => {
  it("a hand-typed company is not verified; an ACRA record and an applied BizFile each back it", async () => {
    const { ctx, ws } = await tenant("verify", [["acra", "READ"], ["intake", "READ"]]);
    const byHand = await company(ws.id, "202699310K", "Kopi Lane Holdings");
    expect((await getCompany(ctx, { companyId: byHand.id })).verification).toEqual({ acra: null, bizfile: null, checked: { acra: true, bizfile: true }, acraEmpty: true });
    await db.acraEntity.create({ data: { workspaceId: ws.id, uen: "202699310K", entityName: "Kopi Lane Holdings", entityStatus: "Struck Off", entityType: "LC", dataAsOf: "2026-11-27" } });
    await db.proposal.create({
      data: { workspaceId: ws.id, source: "BIZFILE", sourceName: "BizFile", resource: "companies", changes: {}, status: "APPLIED", sourceKind: "BIZFILE", companyId: byHand.id, decidedAt: new Date("2026-11-20T04:00:00Z") },
    });
    await db.proposal.create({
      data: { workspaceId: ws.id, source: "BIZFILE", sourceName: "BizFile", resource: "companies", changes: {}, status: "PENDING", sourceKind: "BIZFILE", companyId: byHand.id },
    });
    const view = (await getCompany(ctx, { companyId: byHand.id })).verification;
    expect(view.acra).toEqual({ accountDueDate: null, annualReturnDate: null, entityStatus: "Struck Off", dataAsOf: "2026-11-27" });
    expect(view.acraEmpty).toBeUndefined();
    expect(new Date(view.bizfile?.at as unknown as string).toISOString()).toBe("2026-11-20T04:00:00.000Z");
  });

  it("an ACRA row with the same UEN in another workspace does not verify the company", async () => {
    const { ctx, ws } = await tenant("verify-own", [["acra", "READ"], ["intake", "READ"]]);
    const other = await makeWorkspace("verify-other");
    workspaces.push(other.id);
    const mine = await company(ws.id, "202699311K", "Kopi Lane Holdings");
    await db.acraEntity.create({ data: { workspaceId: other.id, uen: "202699311K", entityName: "Kopi Lane Holdings", entityStatus: "Live", entityType: "LC", dataAsOf: "2026-11-27" } });
    const verification = (await getCompany(ctx, { companyId: mine.id })).verification;
    expect(verification.acra).toBeNull();
    expect(verification.acraEmpty).toBe(true);
  });

  it("marks a source as not checked when the person may not read it", async () => {
    const { ctx, ws } = await tenant("verify-denied");
    const co = await company(ws.id, "202699312K", "Kopi Lane Holdings");
    await db.acraEntity.create({ data: { workspaceId: ws.id, uen: "202699312K", entityName: "Kopi Lane Holdings", entityStatus: "Live", entityType: "LC", dataAsOf: "2026-11-27" } });
    expect((await getCompany(ctx, { companyId: co.id })).verification).toEqual({ acra: null, bizfile: null, checked: { acra: false, bizfile: false } });
  });

  it("listCompanies with a companyId returns only that company and counts only it", async () => {
    const { ctx, ws } = await tenant("scope-list");
    const a = await company(ws.id, "202699320K", "Kopi Lane Holdings");
    await company(ws.id, "202699321K", "Teh Tarik Trading");
    const all = await listCompanies(ctx, {});
    expect(all.total).toBe(2);
    const one = await listCompanies(ctx, { companyId: a.id });
    expect(one.rows.map((r) => r.id)).toEqual([a.id]);
    expect(one.total).toBe(1);
    expect(Object.values(one.stageCounts).reduce((s, n) => s + n, 0)).toBe(1);
  });

  it("listCompanies and readCompanyScope ignore another workspace's company id", async () => {
    const { ctx, ws } = await tenant("scope-own");
    await company(ws.id, "202699330K", "Kopi Lane Holdings");
    const other = await tenant("scope-other");
    const foreign = await company(other.ws.id, "202699331K", "Teh Tarik Trading");
    expect((await listCompanies(ctx, { companyId: foreign.id })).rows).toEqual([]);
    mocks.cookieCompanyId = foreign.id;
    expect(await readCompanyScope(ctx)).toBeUndefined();
    mocks.cookieCompanyId = null;
  });
});

describe("an accepted proposal that clears the year end", () => {
  it("records the proposal title as the reason in the audit entry", async () => {
    const { ctx, ws } = await tenant("fye-clear-proposal");
    const co = await company(ws.id, "202699340K", "Kopi Lane Holdings");
    const proposal = { id: "p1", title: "BizFile update", resource: "companies", companyId: co.id, contactId: null, changes: {} };
    const fields = [
      { id: "f1", fieldKey: "company.financialYearEndDay", incomingValue: null },
      { id: "f2", fieldKey: "company.financialYearEndMonth", incomingValue: null },
    ];
    await companyProfileApplier.apply(ctx, proposal as never, fields as never);
    const row = await db.company.findUniqueOrThrow({ where: { id: co.id } });
    expect([row.financialYearEndDay, row.financialYearEndMonth]).toEqual([null, null]);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, action: "COMPANY_UPDATED" } });
    expect((audit.after as { fyeClearReason: string }).fyeClearReason).toBe("Cleared by an accepted change: BizFile update");
  });
});
