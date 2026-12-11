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

function dayOffset(days: number): Date {
  return new Date(Date.parse(storedDayKey(sgToday()) + "T00:00:00.000Z") + days * 86_400_000);
}

describe("deadline table sorting", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("sorts the whole list by a column before cutting pages, and keeps the default order without a sort", async () => {
    const ws = await makeWorkspace("dl-sort");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await createCompany(ctx, { uen: "202699004H", name: "Harbourline Logistics" });
    const catalog = await makeServiceCatalog(ws.id);
    const assigned = await assignServiceVariant(ctx, { companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } });
    const service = (assigned as { service: { id: string } }).service;
    await generateServiceCycles(ctx, { clientServiceId: service.id });
    const first = await db.deadlineOccurrence.findFirstOrThrow({ where: { workspaceId: ws.id, clientServiceId: service.id } });
    await db.deadlineOccurrence.deleteMany({ where: { workspaceId: ws.id, id: { not: first.id } } });
    // offset in days from today, unconfirmed
    const cases: [number, boolean][] = [[-10, false], [5, true], [0, false], [20, false], [6, false], [-2, true]];
    for (const [index, [offset, unconfirmed]] of cases.entries()) {
      const data = { operativeDueDate: dayOffset(offset), calculatedDueDate: dayOffset(offset), filingStatusUnconfirmed: unconfirmed, periodProvisional: false };
      if (index === 0) {
        await db.deadlineOccurrence.update({ where: { id: first.id }, data });
        continue;
      }
      await db.deadlineOccurrence.create({
        data: {
          ...data, workspaceId: ws.id, companyId: company.id, clientServiceId: service.id, cycleId: first.cycleId, ruleVersionId: first.ruleVersionId,
          milestoneKey: "sort-" + index, deadlineType: first.deadlineType,
        },
      });
    }

    const byDue = await listDeadlines(ctx, { limit: 200 });
    expect(byDue.rows.map((row) => row.dueDay)).toEqual([...byDue.rows.map((row) => row.dueDay)].sort());

    // Descending by due date, two rows a page: the pages follow the sort, not the default order.
    const sort = { key: "due", dir: "desc" };
    const pageOne = await listDeadlines(ctx, { sort, limit: 2, page: 1 });
    const pageTwo = await listDeadlines(ctx, { sort, limit: 2, page: 2 });
    const desc = [...byDue.rows].reverse().map((row) => row.id);
    expect(pageOne.rows.map((row) => row.id)).toEqual(desc.slice(0, 2));
    expect(pageTwo.rows.map((row) => row.id)).toEqual(desc.slice(2, 4));
    expect(pageOne.total).toBe(6);
    expect(pageOne.totalPages).toBe(3);

    // The status sorts by urgency: overdue first (the late one that needs a check too), then due today, pending, to be confirmed.
    const byStatus = await listDeadlines(ctx, { sort: { key: "status", dir: "asc" }, limit: 200 });
    const timings = byStatus.rows.map((row) => row.timing + (row.filingStatusUnconfirmed ? "+check" : ""));
    expect(timings.slice(0, 2).sort()).toEqual(["OVERDUE", "OVERDUE+check"]);
    expect(timings[2]).toBe("DUE_TODAY");
    expect(timings.at(-1)).toMatch(/\+check$/);
  });

  it("opens on open deadlines, not on older filed ones, without a sort", async () => {
    const ws = await makeWorkspace("dl-default");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await createCompany(ctx, { uen: "202699005M", name: "Harbourline Logistics" });
    const catalog = await makeServiceCatalog(ws.id);
    const assigned = await assignServiceVariant(ctx, { companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } });
    const service = (assigned as { service: { id: string } }).service;
    await generateServiceCycles(ctx, { clientServiceId: service.id });
    const first = await db.deadlineOccurrence.findFirstOrThrow({ where: { workspaceId: ws.id, clientServiceId: service.id } });
    await db.deadlineOccurrence.deleteMany({ where: { workspaceId: ws.id, id: { not: first.id } } });
    const filedDay = new Date("2025-02-01T00:00:00Z");
    await db.deadlineOccurrence.update({ where: { id: first.id }, data: { status: "COMPLETED", operativeDueDate: filedDay, calculatedDueDate: filedDay } });
    const open = await db.deadlineOccurrence.create({
      data: {
        workspaceId: ws.id, companyId: company.id, clientServiceId: service.id, cycleId: first.cycleId, ruleVersionId: first.ruleVersionId,
        milestoneKey: "open", deadlineType: first.deadlineType, operativeDueDate: dayOffset(30), calculatedDueDate: dayOffset(30),
      },
    });
    const listed = await listDeadlines(ctx, {});
    expect(listed.rows.map((row) => row.id)).toEqual([open.id, first.id]);
  });

  it("rejects a sort column it does not know", async () => {
    const ws = await makeWorkspace("dl-sort-bad");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    await expect(listDeadlines(personCtx(user.id, ws.id, role.id), { sort: { key: "ownerName", dir: "asc" } })).rejects.toThrow();
  });
});
