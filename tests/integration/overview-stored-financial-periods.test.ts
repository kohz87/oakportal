import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { loadStoredFinancialPeriods } from "@/app/(staff)/companies/[id]/_components/load-stored-financial-periods";
import { createCompany } from "@/server/companies/create-company";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

async function workspaceWithCompany(label: string, uen: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, [["companies", "CREATE"], ["companies", "READ"]]);
  const user = await makeUser({ name: "ZZ UX TEST User" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { name: "ZZ UX TEST Pte. Ltd.", uen, incorporationDate: "2025-03-04", financialYearEndDay: 31, financialYearEndMonth: 12 });
  return { ws, ctx, company };
}

describe("the overview's stored financial periods", () => {
  it("reads only this company's periods in this workspace, earliest first", async () => {
    const a = await workspaceWithCompany("ov-periods-a", "202699301A");
    const b = await workspaceWithCompany("ov-periods-b", "202699302B");
    const row = (x: typeof a, start: string, end: string) =>
      db.companyFinancialPeriod.create({ data: { workspaceId: x.ws.id, companyId: x.company.id, periodStart: new Date(start), periodEnd: new Date(end) } });
    await row(a, "2026-01-01", "2026-12-31");
    await row(a, "2025-03-04", "2025-12-31");
    await row(b, "2025-03-04", "2026-06-30");
    const periods = await loadStoredFinancialPeriods(a.ctx, a.company.id);
    expect(periods.map((p) => new Date(p.periodEnd).toISOString().slice(0, 10))).toEqual(["2025-12-31", "2026-12-31"]);
    expect(await loadStoredFinancialPeriods(a.ctx, b.company.id)).toEqual([]);
  }, 120_000);
});
