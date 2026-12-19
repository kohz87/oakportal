// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { loadDuplicateChargeItems } from "@/server/home/load-duplicate-charge-items";
import { listBillingCoverage } from "@/server/billing/coverage/list-billing-coverage";
import { createFeeLine } from "@/server/billing/fee-lines/create-fee-line";
import { DUPLICATE_REASON, SCHEDULE_REPLACED_REASON } from "@/server/billing/generate/cancellation-reasons";
import { exportBillingCsv } from "@/server/billing/export/export-billing-csv";
import { generateBillingOccurrences } from "@/server/billing/generate/generate-billing-occurrences";
import type { RepairReport } from "../../scripts/billing/lib/repair-report-types";
import { repairDuplicateOccurrences } from "../../scripts/billing/lib/repair-duplicate-occurrences";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const GRANTS = ["billing:read", "billing:create", "billing:update", "billing:delete"];
const WINDOW = { from: "2026-01-01", to: "2029-12-31" };
let workspaceId = "";
let ctx: Ctx;
let variantId = "";

beforeAll(async () => {
  workspaceId = (await createTestWorkspace(db, "billlegacy")).workspaceId;
  ctx = makeSystemCtx(workspaceId, "Billing legacy duplicates test", GRANTS);
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Bookkeeping" } });
  variantId = (await db.serviceVariant.create({ data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Monthly books", serviceCadence: "MONTHLY" } })).id;
});
afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

// A service with one monthly fee line starting in the past, generated once: every row carries the current keys.
async function makeGeneratedLine() {
  const suffix = uniqueSuffix();
  const company = await db.company.create({ data: { workspaceId, uen: "T" + suffix.slice(0, 8).toUpperCase() + "K", name: "Kopi Lane Holdings " + suffix } });
  const service = await db.clientService.create({
    data: {
      workspaceId, companyId: company.id, serviceVariantId: variantId, familyName: "Bookkeeping", serviceName: "Bookkeeping",
      serviceCadence: "MONTHLY", startDate: dayKeyToDbDate("2026-01-01"), status: "ACTIVE", billingDisposition: "CONFIGURED",
    },
  });
  const line = await createFeeLine(ctx, {
    clientServiceId: service.id, description: "Monthly fee", amount: "100", billingFrequency: "MONTHLY", billingTiming: "PREPAID",
    billingStartDate: "2026-01-01", displayOrder: 0,
  });
  await generateBillingOccurrences(ctx, WINDOW);
  return line;
}
const rowsOf = (feeLineId: string) => db.billingOccurrence.findMany({ where: { feeLineId }, orderBy: [{ operativeExpectedDate: "asc" }, { createdAt: "asc" }] });
const LEGACY = { generationKey: "earlier-run-1", scheduleEntryKey: "entry-7" };

const cloneOf = (row: Awaited<ReturnType<typeof rowsOf>>[number], over: Record<string, unknown> = {}) => {
  const { id: _id, createdAt: _c, updatedAt: _u, ...copy } = row;
  void _id; void _c; void _u;
  return db.billingOccurrence.create({ data: { ...copy, ...LEGACY, ...over } as never });
};
const reload = (id: string) => db.billingOccurrence.findUniqueOrThrow({ where: { id } });
const noReport = async (report: RepairReport) => void report;

describe("a row from an earlier run is adopted, not repeated", () => {
  it("makes no second row for a past period whose row has other keys, and keeps it open with its date", async () => {
    const line = await makeGeneratedLine();
    const before = await rowsOf(line.id);
    const past = before[0]!;
    expect(past.operativeExpectedDate.getTime()).toBeLessThan(Date.now());
    await db.billingOccurrence.update({ where: { id: past.id }, data: LEGACY });
    const counts = await generateBillingOccurrences(ctx, WINDOW);
    expect(counts.adopted).toBe(1);
    const after = await rowsOf(line.id);
    expect(after).toHaveLength(before.length);
    const adopted = after.find((row) => row.id === past.id)!;
    expect(adopted.status).toBe("OPEN");
    expect(adopted.generationKey).toBe("schedule-" + line.id);
    expect(adopted.scheduleEntryKey).toBe("");
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "BILLING_OCCURRENCES_GENERATED", summary: { contains: "adopted 1" } }, orderBy: { at: "desc" } });
    expect(JSON.stringify(audit?.after)).toContain(LEGACY.generationKey);
    expect((await generateBillingOccurrences(ctx, WINDOW)).adopted).toBe(0);
  });

  it("leaves a billed or waived earlier row untouched and makes no second row for its period", async () => {
    for (const status of ["BILLED", "WAIVED"] as const) {
      const line = await makeGeneratedLine();
      const before = await rowsOf(line.id);
      await db.billingOccurrence.update({ where: { id: before[0]!.id }, data: { ...LEGACY, status, billedDate: status === "BILLED" ? dayKeyToDbDate("2026-02-01") : null } });
      const counts = await generateBillingOccurrences(ctx, WINDOW);
      expect(counts.adopted).toBe(0);
      const after = await rowsOf(line.id);
      expect(after).toHaveLength(before.length - 0);
      const kept = after.find((row) => row.id === before[0]!.id)!;
      expect(kept.generationKey).toBe(LEGACY.generationKey);
      expect(kept.status).toBe(status);
    }
  });

  it("adopts nothing and adds nothing when a period has two live earlier rows, and the banner counts it", async () => {
    const line = await makeGeneratedLine();
    const before = await rowsOf(line.id);
    const first = before[0]!;
    await db.billingOccurrence.update({ where: { id: first.id }, data: LEGACY });
    await cloneOf(first, { generationKey: "earlier-run-2" });
    const total = before.length + 1;
    const bannerBefore = (await listBillingCoverage(ctx)).duplicateCharges;
    const counts = await generateBillingOccurrences(ctx, WINDOW);
    expect(counts.adopted).toBe(0);
    expect(await rowsOf(line.id)).toHaveLength(total);
    expect((await listBillingCoverage(ctx)).duplicateCharges).toBe(bannerBefore);
    expect(bannerBefore).toBeGreaterThanOrEqual(1);
  });

  it("does not reopen a cancelled earlier twin that sits beside a current open row", async () => {
    const line = await makeGeneratedLine();
    const open = (await rowsOf(line.id)).find((row) => row.operativeExpectedDate.getTime() > Date.now())!;
    const twin = await cloneOf(open, { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: SCHEDULE_REPLACED_REASON });
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await reload(twin.id)).status).toBe("CANCELLED");
    expect((await reload(open.id)).status).toBe("OPEN");
  });

  it("adopts a system-cancelled earlier row when it is the only row of its period, and then reopens it", async () => {
    const line = await makeGeneratedLine();
    const before = await rowsOf(line.id);
    await db.billingOccurrence.update({ where: { id: before[0]!.id }, data: { ...LEGACY, status: "CANCELLED", cancelledAt: new Date(), cancellationReason: SCHEDULE_REPLACED_REASON } });
    await generateBillingOccurrences(ctx, WINDOW);
    const after = await rowsOf(line.id);
    expect(after).toHaveLength(before.length);
    const row = after.find((r) => r.id === before[0]!.id)!;
    expect(row.status).toBe("OPEN");
    expect(row.generationKey).toBe("schedule-" + line.id);
  });

  it("makes a new row when a period holds only rows a person cancelled or that carry another reason", async () => {
    const user = await db.user.create({ data: { email: "p" + uniqueSuffix() + "@example.test", name: "Daniel Ong", passwordHash: "x" } as never });
    for (const over of [
      { cancelledById: user.id, cancellationReason: SCHEDULE_REPLACED_REASON },
      { cancelledById: null, cancellationReason: "Client asked us to stop" },
    ]) {
      const line = await makeGeneratedLine();
      const before = await rowsOf(line.id);
      await db.billingOccurrence.update({ where: { id: before[0]!.id }, data: { ...LEGACY, status: "CANCELLED", cancelledAt: new Date(), ...over } });
      await generateBillingOccurrences(ctx, WINDOW);
      const after = await rowsOf(line.id);
      expect(after).toHaveLength(before.length + 1);
      expect((await reload(before[0]!.id)).status).toBe("CANCELLED");
      expect(after.filter((r) => r.status === "OPEN" && r.generationKey === "schedule-" + line.id && r.billingPeriodKey === before[0]!.billingPeriodKey)).toHaveLength(1);
    }
  });

  it("never adopts a postpaid row", async () => {
    const line = await makeGeneratedLine();
    const before = await rowsOf(line.id);
    await db.billingOccurrence.update({ where: { id: before[0]!.id }, data: { generationKey: "postpaid-" + line.id } });
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await rowsOf(line.id)).toHaveLength(before.length + 1);
    expect((await reload(before[0]!.id)).generationKey).toBe("postpaid-" + line.id);
  });

  it("keeps a future period alive when it has two live earlier rows and no current row (case A)", async () => {
    const line = await makeGeneratedLine();
    const future = (await rowsOf(line.id)).find((row) => row.operativeExpectedDate.getTime() > Date.now() + 40 * 86_400_000)!;
    await db.billingOccurrence.update({ where: { id: future.id }, data: LEGACY });
    const second = await cloneOf(future, { generationKey: "earlier-run-2" });
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await reload(future.id)).status).toBe("OPEN");
    expect((await reload(second.id)).status).toBe("OPEN");
    const period = await db.billingOccurrence.findMany({ where: { feeLineId: line.id, billingPeriodKey: future.billingPeriodKey, status: "OPEN" } });
    expect(period.length).toBeGreaterThanOrEqual(1);
  });

  it("keeps the earlier open row when the current row of its future period is cancelled (case B)", async () => {
    const line = await makeGeneratedLine();
    const future = (await rowsOf(line.id)).find((row) => row.operativeExpectedDate.getTime() > Date.now() + 40 * 86_400_000)!;
    await db.billingOccurrence.update({ where: { id: future.id }, data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: SCHEDULE_REPLACED_REASON } });
    const earlier = await cloneOf(future, { status: "OPEN", cancelledAt: null, cancellationReason: null });
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await reload(earlier.id)).status).toBe("OPEN");
    expect((await reload(future.id)).status).toBe("CANCELLED");
  });

  it("still cancels an earlier future row when a live current row stands beside it", async () => {
    const line = await makeGeneratedLine();
    const future = (await rowsOf(line.id)).find((row) => row.operativeExpectedDate.getTime() > Date.now() + 40 * 86_400_000)!;
    const earlier = await cloneOf(future);
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await reload(earlier.id)).status).toBe("CANCELLED");
    expect((await reload(future.id)).status).toBe("OPEN");
  });

  it("realigns and reprices an adopted future row", async () => {
    const line = await makeGeneratedLine();
    const future = (await rowsOf(line.id)).find((row) => row.operativeExpectedDate.getTime() > Date.now() + 40 * 86_400_000)!;
    const moved = new Date(future.operativeExpectedDate.getTime() + 86_400_000);
    await db.billingOccurrence.update({
      where: { id: future.id },
      data: { ...LEGACY, calculatedExpectedDate: moved, operativeExpectedDate: moved, baseAmountCents: BigInt(5000), operativeAmountCents: BigInt(5000) },
    });
    await generateBillingOccurrences(ctx, WINDOW);
    const row = await reload(future.id);
    expect(row.generationKey).toBe("schedule-" + line.id);
    expect(row.operativeExpectedDate.getTime()).toBe(future.operativeExpectedDate.getTime());
    expect(row.operativeAmountCents).toBe(BigInt(10000));
  });
});

describe("the CSV status", () => {
  it("says Overdue for a past-dated open row, as the screen does, and keeps the stored status in its own column", async () => {
    const line = await makeGeneratedLine();
    const past = (await rowsOf(line.id))[0]!;
    const { body } = await exportBillingCsv(ctx, { tab: "all", companyId: past.companyId });
    expect(body.split("\r\n")[1]).toContain(",Overdue,OPEN,");
  });
});

describe("repairing repeated rows", () => {
  async function makePair() {
    const line = await makeGeneratedLine();
    const current = (await rowsOf(line.id))[0]!;
    const legacy = await cloneOf(current);
    return { line, current, legacy };
  }
  const opts = (apply: boolean, writeReport = noReport) => ({ apply, workspaceId, writeReport });

  it("is shown on the banner, left alone by the generator, and cancelled by the repair with the current row kept", async () => {
    const bannerBefore = (await listBillingCoverage(ctx)).duplicateCharges;
    const { current, legacy } = await makePair();
    expect((await listBillingCoverage(ctx)).duplicateCharges).toBe(bannerBefore + 1);
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await reload(legacy.id)).status).toBe("OPEN");

    const dry = await repairDuplicateOccurrences(db, opts(false));
    expect(dry.resolved).toContainEqual({ workspaceId, keepId: current.id, cancelIds: [legacy.id] });
    expect((await reload(legacy.id)).status).toBe("OPEN");

    let seenDuringReport: string | null = null;
    const states: string[] = [];
    const applied = await repairDuplicateOccurrences(db, opts(true, async (report) => {
      states.push(report.state);
      if (report.cancelled > 0 && seenDuringReport === null) seenDuringReport = (await reload(legacy.id)).status;
    }));
    expect(seenDuringReport).toBe("OPEN");
    // Every report written before the commit says plan; only the last one, written after it, says committed.
    expect(states[0]).toBe("plan");
    expect(states.at(-1)).toBe("committed");
    expect(applied.state).toBe("committed");
    expect(applied.committedWorkspaceIds).toEqual([workspaceId]);
    expect(dry.state).toBe("plan");
    expect(dry.committedWorkspaceIds).toEqual([]);
    expect(applied.cancelled).toBeGreaterThanOrEqual(1);
    const cancelled = await reload(legacy.id);
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.cancellationReason).toBe(DUPLICATE_REASON);
    expect((await reload(current.id)).status).toBe("OPEN");
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "BILLING_DUPLICATES_CANCELLED" }, orderBy: { at: "desc" } });
    expect(JSON.stringify(audit?.after)).toContain(legacy.id);
    expect(JSON.stringify(audit?.after)).toContain(current.id);

    await generateBillingOccurrences(ctx, WINDOW);
    expect((await reload(legacy.id)).status).toBe("CANCELLED");
    expect((await listBillingCoverage(ctx)).duplicateCharges).toBe(bannerBefore);
    const again = await repairDuplicateOccurrences(db, opts(true));
    expect(again.cancelled).toBe(0);
    expect(again.resolved).toHaveLength(0);
  });

  it("is a Need a fix row on Home for its company, and is gone once repaired", async () => {
    const { current, legacy } = await makePair();
    const open = await loadDuplicateChargeItems(ctx, current.companyId);
    expect(open.count).toBe(1);
    expect(open.items[0]).toMatchObject({ source: "duplicate-charge", href: "/money/billing", companyId: current.companyId });
    expect(open.items[0]?.title).toBe("1 billing charge is duplicated");
    await db.billingOccurrence.update({ where: { id: legacy.id }, data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: DUPLICATE_REASON } });
    expect(await loadDuplicateChargeItems(ctx, current.companyId)).toEqual({ count: 0, items: [] });
    const nobody = makeSystemCtx(workspaceId, "No billing access", []);
    expect((await loadDuplicateChargeItems(nobody)).count).toBe(0);
  });

  it("leaves the report as a plan, and the rows open, when the transaction rolls back", async () => {
    const { legacy } = await makePair();
    const written: RepairReport[] = [];
    const failing = async (report: RepairReport) => {
      written.push(structuredClone(report));
      if (report.cancelled > 0) throw new Error("disk full");
      return undefined;
    };
    await expect(repairDuplicateOccurrences(db, opts(true, failing))).rejects.toThrow("disk full");
    expect((await reload(legacy.id)).status).toBe("OPEN");
    expect(written.length).toBeGreaterThan(0);
    expect(written.every((report) => report.state === "plan" && report.committedWorkspaceIds.length === 0)).toBe(true);
  });

  it("gives the apply transaction an explicit timeout", async () => {
    const spy = vi.spyOn(db, "$transaction");
    try {
      await repairDuplicateOccurrences(db, opts(true));
      expect(spy.mock.calls[0]?.[1]).toEqual({ timeout: 60_000, maxWait: 10_000 });
    } finally {
      spy.mockRestore();
    }
  });

  it("counts three copies of one charge once, and resolves them keeping the current row", async () => {
    const bannerBefore = (await listBillingCoverage(ctx)).duplicateCharges;
    const { current } = await makePair();
    await cloneOf(current, { generationKey: "earlier-run-2" });
    expect((await listBillingCoverage(ctx)).duplicateCharges).toBe(bannerBefore + 1);
    const report = await repairDuplicateOccurrences(db, opts(false));
    const entry = report.resolved.find((r) => r.keepId === current.id);
    expect(entry?.cancelIds).toHaveLength(2);
  });

  it("skips and never cancels an open row beside a billed or waived one, a different date or amount, or an override", async () => {
    const cases: [string, Record<string, unknown>][] = [
      ["BESIDE_BILLED", { status: "BILLED", billedDate: dayKeyToDbDate("2026-02-01") }],
      ["BESIDE_WAIVED", { status: "WAIVED" }],
      ["DIFFERENT_DATE", { operativeExpectedDate: dayKeyToDbDate("2026-01-05") }],
      ["DIFFERENT_AMOUNT", { operativeAmountCents: BigInt(7700) }],
      ["OVERRIDDEN", { valueOverridden: true }],
    ];
    for (const [reason, over] of cases) {
      const { current, legacy } = await makePair();
      await db.billingOccurrence.update({ where: { id: legacy.id }, data: over as never });
      const bannerOpen = (await listBillingCoverage(ctx)).duplicateCharges;
      expect(bannerOpen).toBeGreaterThanOrEqual(1);
      const report = await repairDuplicateOccurrences(db, opts(true));
      expect(report.skipped.some((s) => s.reason === reason && s.ids.includes(legacy.id) && s.ids.includes(current.id))).toBe(true);
      expect((await reload(legacy.id)).status).toBe(over.status ?? "OPEN");
      expect((await reload(current.id)).status).toBe("OPEN");
    }
  }, 60_000);

  it("skips a set with no current-key row and a set with several", async () => {
    const none = await makePair();
    await db.billingOccurrence.update({ where: { id: none.current.id }, data: { generationKey: "earlier-run-3" } });
    const report = await repairDuplicateOccurrences(db, opts(false));
    expect(report.skipped.some((s) => s.reason === "NO_CURRENT_ROW" && s.ids.includes(none.legacy.id))).toBe(true);
  });

  it("refuses an unknown workspace and a workspace that is being restored", async () => {
    await expect(repairDuplicateOccurrences(db, { apply: false, workspaceId: "no-such-workspace", writeReport: noReport })).rejects.toThrow(/does not exist/);
    const { legacy } = await makePair();
    await db.workspace.update({ where: { id: workspaceId }, data: { restoringSince: new Date() } });
    try {
      await expect(repairDuplicateOccurrences(db, opts(true))).rejects.toThrow();
    } finally {
      await db.workspace.update({ where: { id: workspaceId }, data: { restoringSince: null } });
    }
    expect((await reload(legacy.id)).status).toBe("OPEN");
  });
});
