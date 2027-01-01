import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { reconcileServiceDeadlines } from "@/server/client-services/reconcile-service-deadlines";
import { updateCompany } from "@/server/companies/update-company";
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
    { uen, incorporationDate: "2015-03-02", financialYearEndDay: 31, financialYearEndMonth: 12 },
    "2025-01-01",
  );
  await reconcileServiceDeadlines(f.ctx, { clientServiceId: f.service.id });
  return f;
}

describe("changing the financial year end", () => {
  // The year 2025 has ended and 2026 has not: from 1 January 2027 a real clock made the periods of these tests others.
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-11T04:00:00.000Z") });
  });
  afterAll(() => {
    vi.useRealTimers();
  });

  it("keeps the deadlines of a period that ended before the change", async () => {
    const { ctx, company, service, ws } = await fixture("fye-keep", "202699201M");
    const before = await deadlineOfPeriod(service.id, "FY2025-12-31");
    expect(before?.status).toBe("OPEN");

    await updateCompany(ctx, { companyId: company.id, financialYearEndDay: 30, financialYearEndMonth: 6 });

    const after = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: before!.id } });
    expect(after.status).toBe("OPEN");
    expect(after.calculatedDueDate.getTime()).toBe(before!.calculatedDueDate.getTime());
    expect(await deadlineOfPeriod(service.id, "FY2025-06-30")).toBeNull();
    expect(await deadlineOfPeriod(service.id, "FY2024-06-30")).toBeNull();
    const kept = await db.companyFinancialPeriod.findMany({ where: { companyId: company.id } });
    const ends = kept.map((p) => p.periodEnd.toISOString().slice(0, 10));
    expect(ends).toContain("2025-12-31");
    expect(ends).not.toContain("2024-12-31");
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "FINANCIAL_PERIODS_KEPT" } })).toBe(1);
  });

  it("flags the first period after the change as provisional and leaves kept periods unflagged", async () => {
    const { ctx, company, service } = await fixture("fye-flag", "202699202M");
    await updateCompany(ctx, { companyId: company.id, financialYearEndDay: 30, financialYearEndMonth: 6 });

    const gap = await db.deadlineOccurrence.findFirst({
      where: { clientServiceId: service.id, status: "OPEN", cycle: { periodStart: new Date("2026-01-01T00:00:00Z") } },
    });
    expect(gap?.periodProvisional).toBe(true);
    const keptDeadline = await deadlineOfPeriod(service.id, "FY2025-12-31");
    expect(keptDeadline?.periodProvisional).toBe(false);
  });

  it("keeps nothing when the old year end is marked as corrected", async () => {
    const { ctx, company, service } = await fixture("fye-corrected", "202699204M");
    await updateCompany(ctx, { companyId: company.id, financialYearEndDay: 30, financialYearEndMonth: 6, fyeChange: "corrected" });
    expect((await deadlineOfPeriod(service.id, "FY2025-12-31"))?.status).toBe("CANCELLED");
    expect(await db.companyFinancialPeriod.count({ where: { companyId: company.id } })).toBe(0);
  });

  it("keeps past periods when the choice is changed", async () => {
    const { ctx, company, service } = await fixture("fye-chosen", "202699205M");
    await updateCompany(ctx, { companyId: company.id, financialYearEndDay: 30, financialYearEndMonth: 6, fyeChange: "changed" });
    expect((await deadlineOfPeriod(service.id, "FY2025-12-31"))?.status).toBe("OPEN");
  });

  it("refuses a staff-form year-end change without the choice", async () => {
    const { ctx, company } = await fixture("fye-refuse", "202699206M");
    await expect(
      updateCompany(ctx, { companyId: company.id, financialYearEndDay: 30, financialYearEndMonth: 6 }, { requireFyeChoice: true }),
    ).rejects.toMatchObject({ fieldErrors: { financialYearEndDay: [expect.any(String)] } });
    const row = await db.company.findUniqueOrThrow({ where: { id: company.id } });
    expect(row.financialYearEndMonth).toBe(12);
  });

  it("needs no choice when the year end goes from or to Not set", async () => {
    const { ctx, company } = await fixture("fye-notset", "202699210M");
    const opts = { requireFyeChoice: true };
    await updateCompany(ctx, { companyId: company.id, financialYearEndDay: null, financialYearEndMonth: null, fyeClearReason: "Year end not confirmed yet" }, opts);
    let row = await db.company.findUniqueOrThrow({ where: { id: company.id } });
    expect(row.financialYearEndMonth).toBeNull();
    await updateCompany(ctx, { companyId: company.id, financialYearEndDay: 30, financialYearEndMonth: 6 }, opts);
    row = await db.company.findUniqueOrThrow({ where: { id: company.id } });
    expect(row.financialYearEndMonth).toBe(6);
  });

  it("does not freeze a past period that has no deadline when the choice is not given", async () => {
    const { ctx, company } = await fixture("fye-nodeadline", "202699207M");
    await updateCompany(ctx, { companyId: company.id, financialYearEndDay: 30, financialYearEndMonth: 6 });
    const ends = (await db.companyFinancialPeriod.findMany({ where: { companyId: company.id } })).map((p) => p.periodEnd.toISOString().slice(0, 10));
    expect(ends).not.toContain("2023-12-31");
  });

  it("keeps the unconfirmed first period of a young company when the choice is changed", async () => {
    const f = await makePeriodFixture(
      "fye-young",
      { uen: "202699208M", incorporationDate: "2025-02-10", financialYearEndDay: 31, financialYearEndMonth: 12 },
      "2025-02-10",
    );
    await reconcileServiceDeadlines(f.ctx, { clientServiceId: f.service.id });
    expect((await deadlineOfPeriod(f.service.id, "FY2025-12-31"))?.status).toBe("OPEN");

    await updateCompany(f.ctx, { companyId: f.company.id, financialYearEndDay: 30, financialYearEndMonth: 6, fyeChange: "changed" });

    expect((await deadlineOfPeriod(f.service.id, "FY2025-12-31"))?.status).toBe("OPEN");
    expect(await deadlineOfPeriod(f.service.id, "FY2025-06-30")).toBeNull();
    const kept = await db.companyFinancialPeriod.findMany({ where: { companyId: f.company.id } });
    expect(kept.map((p) => p.periodEnd.toISOString().slice(0, 10))).toContain("2025-12-31");
    expect(kept.every((p) => p.confirmedAt === null)).toBe(true);
  });

  it("keeps the first period without a choice when it has a live deadline", async () => {
    const f = await makePeriodFixture(
      "fye-young-nochoice",
      { uen: "202699209M", incorporationDate: "2025-02-10", financialYearEndDay: 31, financialYearEndMonth: 12 },
      "2025-02-10",
    );
    await reconcileServiceDeadlines(f.ctx, { clientServiceId: f.service.id });
    await updateCompany(f.ctx, { companyId: f.company.id, financialYearEndDay: 30, financialYearEndMonth: 6 });
    expect((await deadlineOfPeriod(f.service.id, "FY2025-12-31"))?.status).toBe("OPEN");
  });

  it("changes nothing on a second reconcile, also right after the change", async () => {
    const { ctx, company, service } = await fixture("fye-stable", "202699203M");
    expect(await reconcileServiceDeadlines(ctx, { clientServiceId: service.id })).toMatchObject({ created: 0, redated: 0, cancelled: 0 });
    await updateCompany(ctx, { companyId: company.id, financialYearEndDay: 30, financialYearEndMonth: 6 });
    expect(await reconcileServiceDeadlines(ctx, { clientServiceId: service.id })).toMatchObject({ created: 0, redated: 0, cancelled: 0 });
  });
});
