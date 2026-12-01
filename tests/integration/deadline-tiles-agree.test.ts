import "./load-test-env";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { deadlineNeedsCheck } from "@/lib/deadlines/deadline-needs-check";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { createCompany } from "@/server/companies/create-company";
import { countOverdueDeadlines } from "@/server/deadlines/count-overdue-deadlines";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { deadlineStatusView } from "@/app/(staff)/deadlines/_lib/deadline-status-view";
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

describe("deadline tiles agree with their lists", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("splits the open deadlines between Overdue, To be confirmed and Pending filing, and Date to check finds every one needing a check", async () => {
    const ws = await makeWorkspace("dl-tiles");
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await createCompany(ctx, { uen: "202699003H", name: "Harbourline Logistics" });
    const catalog = await makeServiceCatalog(ws.id);
    const assigned = await assignServiceVariant(ctx, { companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } });
    const service = (assigned as { service: { id: string } }).service;
    await generateServiceCycles(ctx, { clientServiceId: service.id });
    const first = await db.deadlineOccurrence.findFirstOrThrow({ where: { workspaceId: ws.id, clientServiceId: service.id } });
    await db.deadlineOccurrence.deleteMany({ where: { workspaceId: ws.id, id: { not: first.id } } });
    // offset in days from today, unconfirmed, provisional
    const cases: [number, boolean, boolean][] = [
      [-10, false, false], [-9, true, false], [-8, false, true], [0, false, false], [0, true, false],
      [5, false, false], [6, true, false], [7, false, true], [40, false, false],
    ];
    for (const [index, [offset, unconfirmed, provisional]] of cases.entries()) {
      const data = { operativeDueDate: dayOffset(offset), calculatedDueDate: dayOffset(offset), filingStatusUnconfirmed: unconfirmed, periodProvisional: provisional };
      if (index === 0) {
        await db.deadlineOccurrence.update({ where: { id: first.id }, data });
        continue;
      }
      await db.deadlineOccurrence.create({
        data: {
          ...data, workspaceId: ws.id, companyId: company.id, clientServiceId: service.id, cycleId: first.cycleId, ruleVersionId: first.ruleVersionId,
          milestoneKey: "tile-" + index, deadlineType: first.deadlineType,
        },
      });
    }

    const open = await listDeadlines(ctx, { status: ["OPEN"], limit: 200 });
    const overdue = await listDeadlines(ctx, { overdue: true, limit: 200 });
    const toConfirm = await listDeadlines(ctx, { unconfirmed: true, limit: 200 });
    const pending = await listDeadlines(ctx, { pending: true, limit: 200 });
    const check = await listDeadlines(ctx, { needsCheck: true, limit: 200 });

    // Each tile's number is its list's total, and together they are every open deadline.
    expect(await countOverdueDeadlines(ctx)).toBe(overdue.total);
    expect(overdue.total).toBe(3);
    expect(toConfirm.total).toBe(3);
    expect(pending.total).toBe(3);
    expect(overdue.total + toConfirm.total + pending.total).toBe(open.total);

    // Every row in a list wears that list's one status.
    const kinds = (rows: typeof open.rows) => new Set(rows.map((row) => deadlineStatusView(row.status, row.timing, deadlineNeedsCheck(row)).kind));
    expect(kinds(overdue.rows)).toEqual(new Set(["overdue"]));
    expect(kinds(toConfirm.rows)).toEqual(new Set(["to_confirm"]));
    expect(kinds(pending.rows)).toEqual(new Set(["pending", "due_today"]));

    // Date to check lists every open deadline needing a check, late or not.
    expect(check.rows.map((row) => row.id).sort()).toEqual(open.rows.filter((row) => deadlineNeedsCheck(row)).map((row) => row.id).sort());
    expect(check.total).toBe(5);
    expect(check.rows.some((row) => row.timing === "OVERDUE")).toBe(true);
  });
});
