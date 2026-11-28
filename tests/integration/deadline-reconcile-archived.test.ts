import "./load-test-env";
import { describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { DEADLINE_RECONCILE_GRANTS } from "@/server/client-services/deadline-reconcile-grants";
import { NotFoundError } from "@/lib/errors";
import { reconcileServiceDeadlines } from "@/server/client-services/reconcile-service-deadlines";
import { reconcileWorkspaceDeadlines } from "@/server/client-services/reconcile-workspace-deadlines";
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

describe("deadline reconcile and archived companies", () => {
  it("leaves the deadlines of an archived company exactly as they are", async () => {
    const { ws, ctx, company, service } = await makePeriodFixture(
      "arch-skip",
      { uen: "202699221M", incorporationDate: "2015-03-02", financialYearEndDay: 31, financialYearEndMonth: 12 },
      "2025-01-01",
    );
    await reconcileServiceDeadlines(ctx, { clientServiceId: service.id });
    const target = await deadlineOfPeriod(service.id, "FY2025-12-31");
    const old = new Date(Date.UTC(2001, 0, 1));
    await db.deadlineOccurrence.update({ where: { id: target!.id }, data: { calculatedDueDate: old } });
    // Direct update on purpose: archiving may also end services in another change, which would hide this filter.
    await db.company.update({ where: { id: company.id }, data: { deletedAt: new Date() } });

    const totals = await reconcileWorkspaceDeadlines(makeSystemCtx(ws.id, "Test", DEADLINE_RECONCILE_GRANTS));
    expect(totals.services).toBe(0);
    const after = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: target!.id } });
    expect(after.calculatedDueDate.getTime()).toBe(old.getTime());
    expect(after.status).toBe("OPEN");
    await expect(reconcileServiceDeadlines(ctx, { clientServiceId: service.id })).rejects.toBeInstanceOf(NotFoundError);
  });
});
