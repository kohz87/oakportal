import "./load-test-env";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { createCompany } from "@/server/companies/create-company";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    { key: "FILE", label: "File", dueDate: input.periodEnd, statutoryDueDate: input.periodEnd, milestones: [{ key: "FILE", label: "File", date: input.periodEnd }] },
  ]),
}));

const GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"], ["companies", "READ"], ["services", "CREATE"], ["services", "READ"], ["deadlines", "CREATE"], ["deadlines", "READ"], ["deadlines", "UPDATE"],
];

const DAY = 86_400_000;

describe("deadline table sort order", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("sorts by status urgency and by company across two companies, and pages follow the sort", async () => {
    const ws = await makeWorkspace("dl-sort-order");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const catalog = await makeServiceCatalog(ws.id);
    const today = Date.parse(storedDayKey(sgToday()) + "T00:00:00.000Z");
    const names = ["Zenith Marine", "Alder Foods"];
    const companyIds: string[] = [];
    const serviceIds: string[] = [];
    for (const [index, name] of names.entries()) {
      const company = await createCompany(ctx, { uen: "20269900" + (index + 5) + "H", name });
      companyIds.push(company.id);
      const assigned = await assignServiceVariant(ctx, { companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } });
      const service = (assigned as { service: { id: string } }).service;
      serviceIds.push(service.id);
      await generateServiceCycles(ctx, { clientServiceId: service.id });
    }
    const all = await db.deadlineOccurrence.findMany({ where: { workspaceId: ws.id } });
    const base = all[0]!;
    await db.deadlineOccurrence.deleteMany({ where: { workspaceId: ws.id, id: { not: base.id } } });
    // status, offset in days from today, unconfirmed, company index; one row per state, Zenith and Alder spread over them.
    const cases: [string, number, boolean, number][] = [
      ["CANCELLED", 3, false, 0], ["WAIVED", 3, false, 1], ["COMPLETED", 3, false, 0], ["OPEN", 8, true, 1],
      ["OPEN", 8, false, 0], ["OPEN", 0, false, 1], ["OPEN", -3, false, 0],
    ];
    for (const [index, [status, offset, unconfirmed, who]] of cases.entries()) {
      const when = new Date(today + offset * DAY);
      const data = { status: status as "OPEN", operativeDueDate: when, calculatedDueDate: when, filingStatusUnconfirmed: unconfirmed, periodProvisional: false };
      if (index === 0) {
        await db.deadlineOccurrence.update({ where: { id: base.id }, data: { ...data, companyId: companyIds[who]!, clientServiceId: serviceIds[who]! } });
        continue;
      }
      await db.deadlineOccurrence.create({
        data: {
          ...data, workspaceId: ws.id, companyId: companyIds[who]!, clientServiceId: serviceIds[who]!, cycleId: base.cycleId,
          ruleVersionId: base.ruleVersionId, milestoneKey: "order-" + index, deadlineType: base.deadlineType,
        },
      });
    }

    const byStatus = await listDeadlines(ctx, { sort: { key: "status", dir: "asc" }, limit: 200 });
    const label = (row: { status: string; timing: string | null; filingStatusUnconfirmed: boolean }) =>
      row.status !== "OPEN" ? row.status : row.filingStatusUnconfirmed ? "TO_CONFIRM" : (row.timing ?? "");
    expect(byStatus.rows.map(label)).toEqual(["OVERDUE", "DUE_TODAY", "UPCOMING", "TO_CONFIRM", "COMPLETED", "WAIVED", "CANCELLED"]);
    const descending = await listDeadlines(ctx, { sort: { key: "status", dir: "desc" }, limit: 200 });
    expect(descending.rows.map(label)).toEqual([...byStatus.rows.map(label)].reverse());

    const byCompany = await listDeadlines(ctx, { sort: { key: "company", dir: "asc" }, limit: 200 });
    const companies = byCompany.rows.map((row) => row.companyName);
    expect(companies).toEqual([...companies].sort());
    expect(new Set(companies)).toEqual(new Set(names));
    expect(companies[0]).toBe("Alder Foods");
    const pageTwo = await listDeadlines(ctx, { sort: { key: "company", dir: "asc" }, limit: 3, page: 2 });
    expect(pageTwo.rows.map((row) => row.id)).toEqual(byCompany.rows.slice(3, 6).map((row) => row.id));
    expect(pageTwo.total).toBe(7);
    expect(pageTwo.capped).toBe(false);

    // Due date and period sort in the database: the same rows, paged by the database order.
    const dueDesc = await listDeadlines(ctx, { sort: { key: "due", dir: "desc" }, limit: 3, page: 2 });
    const dueAll = await listDeadlines(ctx, { sort: { key: "due", dir: "desc" }, limit: 200 });
    expect(dueDesc.rows.map((row) => row.id)).toEqual(dueAll.rows.slice(3, 6).map((row) => row.id));
    expect(dueAll.rows.map((row) => row.dueDay)).toEqual([...dueAll.rows.map((row) => row.dueDay)].sort().reverse());
    const byPeriod = await listDeadlines(ctx, { sort: { key: "period", dir: "asc" }, limit: 200 });
    expect(byPeriod.total).toBe(7);
    expect(byPeriod.rows).toHaveLength(7);
    expect(byPeriod.capped).toBe(false);
  });
});
