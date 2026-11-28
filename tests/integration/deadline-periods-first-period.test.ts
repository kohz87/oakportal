import "./load-test-env";
import { describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { RECONCILE_CANCEL_REASON } from "@/server/client-services/apply-cycle-plan-diff";
import { reconcileServiceDeadlines } from "@/server/client-services/reconcile-service-deadlines";
import { confirmFinancialPeriod } from "@/server/companies/confirm-financial-period";
import { listFinancialPeriods } from "@/server/companies/list-financial-periods";
import { removeFinancialPeriod } from "@/server/companies/remove-financial-period";
import { createTask } from "@/server/tasks/create-task";
import { makeRole } from "./helpers/make-role";
import { makeMembership } from "./helpers/make-membership";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { deadlineOfPeriod } from "./helpers/deadline-of-period";
import { makePeriodFixture } from "./helpers/make-period-fixture";

// The date engine is mocked: each occurrence is due on its period end, so the expected dates are known.
vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    {
      key: "FILE",
      label: "File",
      dueDate: input.periodEnd,
      statutoryDueDate: input.periodEnd,
      milestones: [{ key: "FILE", label: "File", date: input.periodEnd }],
    },
  ]),
}));

async function fixture(label: string, uen: string) {
  const f = await makePeriodFixture(
    label,
    { uen, incorporationDate: "2025-10-15", financialYearEndDay: 31, financialYearEndMonth: 12 },
    "2025-10-15",
  );
  await reconcileServiceDeadlines(f.ctx, { clientServiceId: f.service.id });
  return f;
}
const LONG_FIRST = { periodStart: "2025-10-15", periodEnd: "2026-12-31" };

describe("the first financial period", () => {
  it("flags an unconfirmed first period and lets staff confirm a longer one", async () => {
    const { ctx, user, company, service, ws } = await fixture("first-confirm", "202699211M");
    const phantom = await deadlineOfPeriod(service.id, "FY2025-12-31");
    expect(phantom?.status).toBe("OPEN");
    expect(phantom?.periodProvisional).toBe(true);

    await confirmFinancialPeriod(ctx, { companyId: company.id, ...LONG_FIRST });

    const dropped = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: phantom!.id } });
    expect(dropped).toMatchObject({ status: "CANCELLED", cancellationReason: RECONCILE_CANCEL_REASON });
    const longer = await deadlineOfPeriod(service.id, "FY2026-12-31");
    expect(longer?.periodProvisional).toBe(false);
    const cycle = await db.serviceCycle.findFirstOrThrow({ where: { clientServiceId: service.id, periodKey: "FY2026-12-31" } });
    expect(cycle.periodStart.toISOString().slice(0, 10)).toBe("2025-10-15");
    const row = await db.companyFinancialPeriod.findFirstOrThrow({ where: { companyId: company.id } });
    expect(row.confirmedById).toBe(user.id);
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "FINANCIAL_PERIOD_CONFIRMED" } })).toBe(1);
  });

  it("keeps a deadline with a manual date override when its period is dropped", async () => {
    const { ctx, company, service } = await fixture("first-override", "202699212M");
    const phantom = await deadlineOfPeriod(service.id, "FY2025-12-31");
    const override = new Date(Date.UTC(2026, 2, 15));
    await db.deadlineOccurrence.update({ where: { id: phantom!.id }, data: { dateOverridden: true, operativeDueDate: override } });

    await confirmFinancialPeriod(ctx, { companyId: company.id, ...LONG_FIRST });

    const after = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: phantom!.id } });
    expect(after.status).toBe("OPEN");
    expect(after.operativeDueDate.getTime()).toBe(override.getTime());
    expect(after.periodProvisional).toBe(true);
  });

  it("keeps a deadline with notes, and one linked to a task, when its period is dropped", async () => {
    const { ctx, company, service } = await fixture("first-worked", "202699213M");
    const phantom = await deadlineOfPeriod(service.id, "FY2025-12-31");
    await db.deadlineOccurrence.update({ where: { id: phantom!.id }, data: { notes: "Client sent the accounts." } });
    await confirmFinancialPeriod(ctx, { companyId: company.id, ...LONG_FIRST });
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: phantom!.id } })).status).toBe("OPEN");
  });

  it("keeps an open deadline that has a linked task", async () => {
    const { ctx, company, service } = await fixture("first-task", "202699214M");
    const phantom = await deadlineOfPeriod(service.id, "FY2025-12-31");
    await createTask(ctx, { title: "File the return", companyId: company.id, deadlineOccurrenceId: phantom!.id });
    await confirmFinancialPeriod(ctx, { companyId: company.id, ...LONG_FIRST });
    const after = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: phantom!.id } });
    expect(after.status).toBe("OPEN");
    expect(after.periodProvisional).toBe(true);
  });

  it("refuses invalid periods and callers without permission", async () => {
    const { ws, ctx, company } = await fixture("first-invalid", "202699215M");
    const id = company.id;
    await expect(confirmFinancialPeriod(ctx, { companyId: id, periodStart: "2025-10-15", periodEnd: "2027-05-31" })).rejects.toBeInstanceOf(ValidationError);
    await expect(confirmFinancialPeriod(ctx, { companyId: id, periodStart: "2025-09-01", periodEnd: "2025-12-31" })).rejects.toBeInstanceOf(ValidationError);
    await expect(confirmFinancialPeriod(ctx, { companyId: id, periodStart: "2026-02-01", periodEnd: "2026-01-31" })).rejects.toBeInstanceOf(ValidationError);
    await confirmFinancialPeriod(ctx, { companyId: id, ...LONG_FIRST });
    await expect(confirmFinancialPeriod(ctx, { companyId: id, periodStart: "2026-06-01", periodEnd: "2027-05-31" })).rejects.toBeInstanceOf(ConflictError);
    await expect(confirmFinancialPeriod({ ...ctx, actor: "agent", channel: "mcp" }, { companyId: id, periodStart: "2027-01-01", periodEnd: "2027-12-31" })).rejects.toBeInstanceOf(PermissionError);
    const readerRole = await makeRole(ws.id, [["companies", "READ"]]);
    const reader = await makeUser({ name: "Arjun Nair" });
    await makeMembership(reader.id, ws.id, readerRole.id);
    await expect(confirmFinancialPeriod(personCtx(reader.id, ws.id, readerRole.id), { companyId: id, periodStart: "2027-01-01", periodEnd: "2027-12-31" })).rejects.toBeInstanceOf(PermissionError);
  });

  it("re-plans from the year end when a confirmed period is removed", async () => {
    const { ctx, ws, company, service } = await fixture("first-remove", "202699216M");
    const phantom = await deadlineOfPeriod(service.id, "FY2025-12-31");
    await confirmFinancialPeriod(ctx, { companyId: company.id, ...LONG_FIRST });
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: phantom!.id } })).status).toBe("CANCELLED");
    const row = await db.companyFinancialPeriod.findFirstOrThrow({ where: { companyId: company.id } });

    await removeFinancialPeriod(ctx, { companyId: company.id, periodId: row.id });

    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: phantom!.id } })).status).toBe("OPEN");
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "FINANCIAL_PERIOD_REMOVED" } })).toBe(1);
  });

  it("lists the derived first period as needing a check", async () => {
    const { ctx, company } = await fixture("first-list", "202699217M");
    const list = await listFinancialPeriods(ctx, { companyId: company.id });
    const first = list.periods.find((p) => p.end === "2025-12-31");
    expect(first).toMatchObject({ source: "DERIVED", needsReview: true });
    expect(first?.reasons).toContain("FIRST_FINANCIAL_PERIOD_UNCONFIRMED");
  });
});
