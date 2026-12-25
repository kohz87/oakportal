import "./load-test-env";
import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { lockPostpaidBilling } from "@/server/billing/generate/lock-postpaid-billing";
import { reconcileBilling } from "@/server/billing/reconcile/reconcile-billing";
import { setBillingDisposition } from "@/server/billing/fee-lines/set-billing-disposition";
import { endService } from "@/server/client-services/end-service";
import { pauseClientService } from "@/server/client-services/pause-client-service";
import { resumeClientService } from "@/server/client-services/resume-client-service";
import { restoreCompany } from "@/server/companies/restore-company";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { uniqueSuffix } from "./helpers/unique-suffix";

// The day the nightly run is first made by this version.
const FIRST = "2026-12-26";
let ctx: Ctx;
let catalog: Awaited<ReturnType<typeof makeServiceCatalog>>;

const clock = (day: string, time = "10:00") => vi.useFakeTimers({ toFake: ["Date"], now: new Date(day + "T" + time + ":00+08:00") });
const night = async (day: string) => {
  clock(day, "03:23");
  await reconcileBilling(ctx, day);
};

beforeEach(async () => {
  ctx = makeSystemCtx((await createTestWorkspace(db, "ended")).workspaceId, "Ended services test", ["billing:read", "billing:create", "billing:update", "services:update", "companies:update", "companies:delete"]);
  catalog = await makeServiceCatalog(ctx.workspaceId);
  await db.deadlineRule.update({ where: { id: catalog.rule.id }, data: { code: "SG_FORM_C" } });
});
afterEach(async () => {
  vi.useRealTimers();
  await deleteTestWorkspace(db, ctx.workspaceId);
});

async function company() {
  return (await db.company.create({ data: { workspaceId: ctx.workspaceId, uen: "T" + uniqueSuffix().slice(0, 8).toUpperCase() + "K", name: "ZZ UX TEST " + uniqueSuffix() } })).id;
}

// A service with a fee raised when Form C is filed.
async function taxService(companyId: string, startDate = "2025-01-01", over: { status?: "ENDED"; endDate?: Date } = {}) {
  const service = await db.clientService.create({
    data: { workspaceId: ctx.workspaceId, companyId, serviceVariantId: catalog.variant.id, familyName: "ZZ", serviceName: "ZZ Tax", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate(startDate), billingDisposition: "CONFIGURED", ...over },
  });
  await db.clientServiceFeeLine.create({
    data: { workspaceId: ctx.workspaceId, clientServiceId: service.id, description: "ZZ Form C", amountCents: BigInt(80000), billingFrequency: "ANNUALLY", billingTiming: "POSTPAID", postpaidTrigger: "SG_FORM_C_FILED" },
  });
  return service.id;
}

async function formCFiled(companyId: string, day: string, yearOfAssessment?: number) {
  const cycle = await db.serviceCycle.create({
    data: { workspaceId: ctx.workspaceId, companyId, ruleId: catalog.rule.id, ruleVersionId: catalog.version.id, periodKey: "2025", periodStart: dayKeyToDbDate("2025-01-01"), periodEnd: dayKeyToDbDate("2025-12-31"), generationKey: uniqueSuffix(), origin: "RULE", evaluationHash: "0".repeat(64) },
  });
  await db.deadlineOccurrence.create({
    data: { workspaceId: ctx.workspaceId, companyId, cycleId: cycle.id, ruleVersionId: catalog.version.id, milestoneKey: "form-c-due", deadlineType: "STATUTORY", calculatedDueDate: dayKeyToDbDate("2026-11-30"), operativeDueDate: dayKeyToDbDate("2026-11-30"), status: "COMPLETED", yearOfAssessment, completedAt: new Date(day + "T11:00:00+08:00") },
  });
}

const bills = async (companyId: string) =>
  (await db.billingOccurrence.findMany({ where: { workspaceId: ctx.workspaceId, companyId }, orderBy: { createdAt: "asc" } })).map((row) => [row.billingPeriodKey, Number(row.operativeAmountCents), row.status, row.operativeExpectedDate.toISOString().slice(0, 10)]);

describe("the filing fee of a service that has ended", () => {
  it("is raised for a filing on the day the service ends, once however many nights pass", async () => {
    await night(FIRST);
    const companyId = await company();
    const id = await taxService(companyId);
    clock("2026-12-28");
    await formCFiled(companyId, "2026-12-28");
    await endService(ctx, { clientServiceId: id, endDate: "2026-12-28" });
    await night("2026-12-29");
    await night("2026-12-30");
    expect(await bills(companyId)).toEqual([["YA2026", 80000, "OPEN", "2026-12-28"]]);
  });

  it("is raised for a filing made before an end date that still lies ahead, also when a night was missed", async () => {
    await night(FIRST);
    const companyId = await company();
    const id = await taxService(companyId);
    clock("2026-12-28");
    await endService(ctx, { clientServiceId: id, endDate: "2027-03-31" });
    await formCFiled(companyId, "2027-02-10");
    await night("2027-02-20");
    expect(await bills(companyId)).toEqual([["YA2026", 80000, "OPEN", "2027-02-10"]]);
  });

  it("on an install that already has ended services, the first night raises nothing for the past, only for the day before it", async () => {
    const [before, yesterday] = [await company(), await company()];
    for (const [companyId, day] of [[before, "2026-11-20"], [yesterday, "2026-12-25"]] as const) {
      await taxService(companyId, "2025-01-01", { status: "ENDED", endDate: dayKeyToDbDate("2026-12-31") });
      await formCFiled(companyId, day);
    }
    await night(FIRST);
    await night("2026-12-27");
    await night("2027-01-15");
    expect(await bills(before)).toEqual([]);
    expect(await bills(yesterday)).toEqual([["YA2026", 80000, "OPEN", "2026-12-25"]]);
    const written = await db.auditLog.findMany({ where: { workspaceId: ctx.workspaceId, action: "BILLING_ENDED_SERVICES_FROM" } });
    expect(written.map((entry) => entry.after)).toEqual([{ from: "2026-12-25" }]);
  });

  it("is not raised twice when the company's next service bills the same filing", async () => {
    await night(FIRST);
    const companyId = await company();
    await taxService(companyId, "2025-01-01", { status: "ENDED", endDate: dayKeyToDbDate("2027-01-31") });
    const next = await taxService(companyId, "2027-01-01");
    await formCFiled(companyId, "2027-01-10");
    await night("2027-01-11");
    expect(await bills(companyId)).toHaveLength(1);
    expect(await db.billingOccurrence.count({ where: { clientServiceId: next } })).toBe(1);
  });

  it("is raised exactly for filings from the day before the first night up to the end date, for any dates", async () => {
    await night(FIRST);
    const offset = fc.integer({ min: -40, max: 40 });
    const cases = fc.sample(fc.record({ filed: offset, end: offset }), { numRuns: 40, seed: 20261225 });
    const made = [];
    for (const { filed, end } of cases) {
      const companyId = await company();
      const [filedOn, endsOn] = [shiftDayKey(FIRST, filed), shiftDayKey(FIRST, end)];
      await taxService(companyId, "2025-01-01", { status: "ENDED", endDate: dayKeyToDbDate(endsOn) });
      await formCFiled(companyId, filedOn);
      made.push({ companyId, filedOn, endsOn });
    }
    await night("2027-03-01");
    for (const one of made) expect({ ...one, billed: (await bills(one.companyId)).length }).toEqual({ ...one, billed: one.filedOn >= "2026-12-25" && one.filedOn <= one.endsOn ? 1 : 0 });
  });
});

describe("one filing, one bill, whatever happens to the services", () => {
  // The first service ended on 31 Jan and overlaps the next one, which bills the filing of 10 Jan.
  async function billedByTheNext() {
    await night(FIRST);
    const companyId = await company();
    const former = await taxService(companyId, "2025-01-01", { status: "ENDED", endDate: dayKeyToDbDate("2027-01-31") });
    const next = await taxService(companyId, "2027-01-01");
    await formCFiled(companyId, "2027-01-10");
    await night("2027-01-11");
    expect((await db.billingOccurrence.findMany({ where: { companyId } })).map((bill) => bill.clientServiceId)).toEqual([next]);
    clock("2027-02-02");
    return { companyId, former, next };
  }
  const changes: [string, (one: { companyId: string; next: string }) => Promise<unknown>][] = [
    ["ended", ({ next }) => endService(ctx, { clientServiceId: next, endDate: "2027-02-02" })],
    ["paused", ({ next }) => pauseClientService(ctx, { clientServiceId: next })],
    ["archived with its company, which is restored", async ({ companyId }) => {
      await softDeleteCompany(ctx, { companyId });
      await night("2027-02-03");
      await restoreCompany(ctx, { companyId });
    }],
    ["paused after its bill was waived", async ({ companyId, next }) => {
      await db.billingOccurrence.updateMany({ where: { companyId }, data: { status: "WAIVED" } });
      await pauseClientService(ctx, { clientServiceId: next });
    }],
  ];
  it.each(changes)("a former service does not bill it again when the service that did is %s", async (_how, change) => {
    const one = await billedByTheNext();
    await change(one);
    await night("2027-02-04");
    await night("2027-02-05");
    expect(await bills(one.companyId)).toHaveLength(1);
  });

  it("two ended services that both had it in their time bill it once, and a service that resumes does not bill it again", async () => {
    await night(FIRST);
    const companyId = await company();
    for (const endDate of ["2027-01-31", "2027-02-28"]) await taxService(companyId, "2025-01-01", { status: "ENDED", endDate: dayKeyToDbDate(endDate) });
    clock("2027-01-02");
    const paused = await taxService(companyId, "2026-06-01");
    await pauseClientService(ctx, { clientServiceId: paused });
    await formCFiled(companyId, "2027-01-10");
    await night("2027-01-11");
    expect(await bills(companyId)).toHaveLength(1);
    await resumeClientService(ctx, { clientServiceId: paused });
    await night("2027-01-12");
    expect(await bills(companyId)).toHaveLength(1);
  });

  it("Review again does not bring back a bill when another service has billed the filing meanwhile", async () => {
    await night(FIRST);
    const companyId = await company();
    const former = await taxService(companyId, "2025-01-01", { status: "ENDED", endDate: dayKeyToDbDate("2027-01-31") });
    const next = await taxService(companyId, "2026-01-01");
    await formCFiled(companyId, "2027-01-10");
    // A run by hand on the day of the filing; the next service is then marked as not billed.
    clock("2027-01-10", "12:00");
    await reconcileBilling(ctx, "2027-01-10");
    await setBillingDisposition(ctx, { clientServiceId: next, disposition: "NOT_REQUIRED", reason: "ZZ covered" });
    await night("2027-01-11");
    await setBillingDisposition(ctx, { clientServiceId: next, disposition: "REVIEW_AGAIN" });
    await night("2027-01-12");
    const live = await db.billingOccurrence.findMany({ where: { companyId, status: { not: "CANCELLED" } } });
    expect(live.map((bill) => bill.clientServiceId)).toEqual([former]);
  });

  it("a run waits for another run of the workspace, and sees what it billed", async () => {
    const { companyId, next } = await billedByTheNext();
    await pauseClientService(ctx, { clientServiceId: next });
    const [bill] = (await db.billingOccurrence.findMany({ where: { companyId } })) as [Awaited<ReturnType<typeof db.billingOccurrence.findFirstOrThrow>>];
    await db.billingOccurrence.deleteMany({ where: { companyId } });
    let second: Promise<void> | null = null;
    await db.$transaction(async (tx) => {
      await lockPostpaidBilling(tx as unknown as ScopedTx, ctx.workspaceId);
      await tx.billingOccurrence.create({ data: bill });
      second = night("2027-02-04");
      await new Promise((resolve) => setTimeout(resolve, 700));
    });
    await second;
    expect(await bills(companyId)).toHaveLength(1);
  });

  it("any order of ending, pausing, resuming, archiving, filing and nights gives at most one live bill for a filing, trigger and year", async () => {
    await night(FIRST);
    const step = fc.record({
      what: fc.constantFrom("night", "night", "night", "file", "file", "end", "pause", "resume", "archive", "restore", "not billed", "review again"),
      which: fc.nat(2), year: fc.constantFrom(2026, 2027), days: fc.nat(12), ends: fc.integer({ min: -20, max: 40 }),
    });
    const starts = fc.array(fc.integer({ min: -300, max: 30 }), { minLength: 2, maxLength: 3 });
    let billed = 0;
    await fc.assert(
      fc.asyncProperty(starts, fc.array(step, { minLength: 6, maxLength: 14 }), async (offsets, steps) => {
        clock(FIRST);
        const companyId = await company();
        const services: string[] = [];
        for (const offset of offsets) services.push(await taxService(companyId, shiftDayKey(FIRST, offset)));
        const filed = new Set<number>();
        let day = FIRST;
        for (const { what, which, year, days, ends } of [...steps, { what: "night", which: 0, year: 2026, days: 1, ends: 0 }]) {
          day = shiftDayKey(day, days);
          clock(day);
          const service = await db.clientService.findUniqueOrThrow({ where: { id: services[which % services.length]! } });
          const archived = (await db.company.findUniqueOrThrow({ where: { id: companyId } })).deletedAt !== null;
          const id = { clientServiceId: service.id };
          if (what === "night") await night(day);
          else if (what === "file" && !filed.has(year)) {
            filed.add(year);
            await formCFiled(companyId, day, year);
          } else if (what === "end" && service.status !== "ENDED") {
            const endDate = dayKeyToDbDate(shiftDayKey(day, ends));
            await endService(ctx, { ...id, endDate: (endDate < service.startDate ? service.startDate : endDate).toISOString().slice(0, 10) });
          } else if (what === "pause" && service.status === "ACTIVE") await pauseClientService(ctx, id);
          else if (what === "resume" && service.status === "PAUSED" && !archived) await resumeClientService(ctx, id);
          else if (what === "archive" && !archived) await softDeleteCompany(ctx, { companyId });
          else if (what === "restore" && archived) await restoreCompany(ctx, { companyId });
          else if (what === "not billed") await setBillingDisposition(ctx, { ...id, disposition: "NOT_REQUIRED", reason: "ZZ covered" });
          else if (what === "review again") await setBillingDisposition(ctx, { ...id, disposition: "REVIEW_AGAIN" });
          const live = await db.billingOccurrence.findMany({ where: { companyId, status: { not: "CANCELLED" } }, select: { billingPeriodKey: true } });
          const years = live.map((bill) => bill.billingPeriodKey);
          expect(new Set(years).size).toBe(years.length);
          billed += years.length;
          // And never none, after a night, when a service that is active now had started by the day of filing.
          if (what !== "night" || archived) continue;
          const active = await db.clientService.findMany({ where: { companyId, status: "ACTIVE", billingDisposition: "CONFIGURED" }, select: { startDate: true } });
          const filings = await db.deadlineOccurrence.findMany({ where: { companyId }, select: { yearOfAssessment: true, completedAt: true } });
          for (const one of filings) if (active.some((service) => service.startDate <= one.completedAt!)) expect(years).toContain("YA" + one.yearOfAssessment);
        }
        await db.company.update({ where: { id: companyId }, data: { deletedAt: new Date() } });
      }),
      { numRuns: 40, seed: 20261225 },
    );
    expect(billed).toBeGreaterThan(20);
  }, 180_000);
});
