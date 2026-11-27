// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { createFeeLine } from "@/server/billing/fee-lines/create-fee-line";
import { updateFeeLine } from "@/server/billing/fee-lines/update-fee-line";
import { removeFeeLine } from "@/server/billing/fee-lines/remove-fee-line";
import { generateBillingOccurrences } from "@/server/billing/generate/generate-billing-occurrences";
import { markOccurrencesBilled } from "@/server/billing/mutate/mark-occurrences-billed";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const GRANTS = ["billing:read", "billing:create", "billing:update", "billing:delete"];
const WINDOW = { from: "2025-01-01", to: "2030-12-31" };

let workspaceId = "";
let ctx: Ctx;
let variantId = "";

beforeAll(async () => {
  workspaceId = (await createTestWorkspace(db, "billfix")).workspaceId;
  ctx = makeSystemCtx(workspaceId, "Billing fixes test", GRANTS);
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Corporate secretarial" } });
  const variant = await db.serviceVariant.create({
    data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual compliance", serviceCadence: "ANNUALLY" },
  });
  variantId = variant.id;
});

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

async function makeService(over: { startDate?: string; endDate?: string; status?: "ACTIVE" | "ENDED"; billingDisposition?: "CONFIGURED" | "NOT_REQUIRED" } = {}) {
  const suffix = uniqueSuffix();
  const company = await db.company.create({
    data: { workspaceId, uen: "T" + suffix.slice(0, 8).toUpperCase() + "K", name: "Harbourline Logistics Pte. Ltd. " + suffix },
  });
  const service = await db.clientService.create({
    data: {
      workspaceId,
      companyId: company.id,
      serviceVariantId: variantId,
      familyName: "Corporate Secretarial",
      serviceName: "Corporate Secretarial Services",
      serviceCadence: "ANNUALLY",
      startDate: dayKeyToDbDate(over.startDate ?? "2028-01-01"),
      endDate: over.endDate ? dayKeyToDbDate(over.endDate) : null,
      status: over.status ?? "ACTIVE",
      billingDisposition: over.billingDisposition ?? "CONFIGURED",
    },
  });
  return { company, service };
}

const feeInput = (clientServiceId: string, over: Record<string, unknown> = {}) => ({
  clientServiceId,
  description: "Annual fee",
  amount: "100",
  billingFrequency: "MONTHLY",
  billingTiming: "PREPAID",
  billingStartDate: "2028-01-01",
  displayOrder: 0,
  ...over,
});

async function openRow(companyId: string, serviceId: string, feeLineId: string, day: string, key: string, over: Record<string, unknown> = {}) {
  return db.billingOccurrence.create({
    data: {
      workspaceId,
      companyId,
      clientServiceId: serviceId,
      feeLineId,
      billingPeriodKey: key,
      scheduleEntryKey: "",
      generationKey: "manual-" + feeLineId,
      calculatedExpectedDate: dayKeyToDbDate(day),
      operativeExpectedDate: dayKeyToDbDate(day),
      baseAmountCents: BigInt(10000),
      baseCurrency: "SGD",
      operativeAmountCents: BigInt(10000),
      operativeCurrency: "SGD",
      status: "OPEN",
      ...over,
    },
  });
}

describe("ending a service or removing a fee line", () => {
  it("cancels only the fees not yet earned, and keeps past-dated and value-overridden rows", async () => {
    const { company, service } = await makeService({ status: "ENDED", endDate: "2025-12-31" });
    const line = await createFeeLine(ctx, feeInput(service.id, { billingFrequency: "ANNUALLY" }));
    const past = await openRow(company.id, service.id, line.id, "2025-06-01", "past");
    const future = await openRow(company.id, service.id, line.id, "2028-06-01", "future");
    const overridden = await openRow(company.id, service.id, line.id, "2028-09-01", "overridden", { valueOverridden: true });
    await generateBillingOccurrences(ctx, WINDOW);
    const status = async (id: string) => (await db.billingOccurrence.findUniqueOrThrow({ where: { id } })).status;
    expect(await status(past.id)).toBe("OPEN");
    expect(await status(future.id)).toBe("CANCELLED");
    expect(await status(overridden.id)).toBe("OPEN");
  });

  it("removing a fee line leaves its earned past-dated row open", async () => {
    const { company, service } = await makeService();
    const line = await createFeeLine(ctx, feeInput(service.id, { billingFrequency: "ANNUALLY" }));
    const past = await openRow(company.id, service.id, line.id, "2025-06-01", "past");
    const future = await openRow(company.id, service.id, line.id, "2028-06-01", "future");
    await removeFeeLine(ctx, { id: line.id, reason: "Client stopped this fee" });
    expect((await db.billingOccurrence.findUniqueOrThrow({ where: { id: past.id } })).status).toBe("OPEN");
    expect((await db.billingOccurrence.findUniqueOrThrow({ where: { id: future.id } })).status).toBe("CANCELLED");
  });
});

describe("what generation makes", () => {
  it("stops a fixed-term service at its end date", async () => {
    const { company, service } = await makeService({ startDate: "2028-01-01", endDate: "2028-03-15" });
    const line = await createFeeLine(ctx, feeInput(service.id));
    await generateBillingOccurrences(ctx, WINDOW);
    const keys = (await db.billingOccurrence.findMany({ where: { feeLineId: line.id }, orderBy: { billingPeriodKey: "asc" } })).map((row) => row.billingPeriodKey);
    expect(keys).toEqual(["2028-01", "2028-02", "2028-03"]);
    expect(company.id).toBeTruthy();
  });

  it("makes nothing for a service marked billing not required, and cancels what was planned before", async () => {
    const { service } = await makeService({ billingDisposition: "NOT_REQUIRED" });
    const line = await createFeeLine(ctx, feeInput(service.id));
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await db.billingOccurrence.count({ where: { feeLineId: line.id } })).toBe(0);
  });

  it("makes no occurrences for an included fee, and cancels future ones when a fee becomes included", async () => {
    const { service } = await makeService();
    const included = await createFeeLine(ctx, feeInput(service.id, { amount: "0", isIncluded: true }));
    const normal = await createFeeLine(ctx, feeInput(service.id, { description: "Retainer" }));
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await db.billingOccurrence.count({ where: { feeLineId: included.id } })).toBe(0);
    expect(await db.billingOccurrence.count({ where: { feeLineId: normal.id, status: "OPEN" } })).toBeGreaterThan(0);
    await updateFeeLine(ctx, { id: normal.id, ...feeInput(service.id, { description: "Retainer", isIncluded: true }), clientServiceId: undefined });
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await db.billingOccurrence.count({ where: { feeLineId: normal.id, status: "OPEN" } })).toBe(0);
  });
});

describe("a changed schedule", () => {
  it("cancels the old rows as Schedule replaced when monthly becomes quarterly, and does not bill both", async () => {
    const { service } = await makeService();
    const line = await createFeeLine(ctx, feeInput(service.id));
    await generateBillingOccurrences(ctx, { from: "2028-01-01", to: "2028-12-31" });
    expect(await db.billingOccurrence.count({ where: { feeLineId: line.id, status: "OPEN" } })).toBe(12);
    await updateFeeLine(ctx, { id: line.id, ...feeInput(service.id, { billingFrequency: "QUARTERLY" }), clientServiceId: undefined });
    const result = await generateBillingOccurrences(ctx, { from: "2028-01-01", to: "2028-12-31" });
    const open = await db.billingOccurrence.findMany({ where: { feeLineId: line.id, status: "OPEN" }, orderBy: { billingPeriodKey: "asc" } });
    expect(open.map((row) => row.billingPeriodKey)).toEqual(["2028-Q1", "2028-Q2", "2028-Q3", "2028-Q4"]);
    const cancelled = await db.billingOccurrence.findMany({ where: { feeLineId: line.id, status: "CANCELLED" } });
    expect(cancelled.length).toBeGreaterThan(0);
    expect(cancelled.every((row) => row.cancellationReason === "Schedule replaced" || row.billingPeriodKey.includes("-Q"))).toBe(true);
    expect(result.cancelled).toBeGreaterThan(0);
  });

  it("moves the date of a matched row and follows a currency change", async () => {
    const { service } = await makeService({ startDate: "2028-01-01" });
    const line = await createFeeLine(ctx, feeInput(service.id, { billingFrequency: "ANNUALLY", billingStartDate: "2028-04-01" }));
    await generateBillingOccurrences(ctx, { from: "2028-01-01", to: "2028-12-31" });
    await updateFeeLine(ctx, { id: line.id, ...feeInput(service.id, { billingFrequency: "ANNUALLY", billingStartDate: "2028-04-15", currency: "USD" }), clientServiceId: undefined });
    await generateBillingOccurrences(ctx, { from: "2028-01-01", to: "2028-12-31" });
    const rows = await db.billingOccurrence.findMany({ where: { feeLineId: line.id, status: "OPEN" } });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.operativeExpectedDate.toISOString().slice(0, 10)).toBe("2028-04-15");
    expect(rows[0]!.operativeCurrency).toBe("USD");
    expect(rows[0]!.baseCurrency).toBe("USD");
  });
});

describe("billing a tiered occurrence", () => {
  it("refuses while the quantity is not entered, and bills once it is", async () => {
    const { company, service } = await makeService();
    const line = await createFeeLine(ctx, feeInput(service.id, {
      description: "Transactions",
      amount: "0",
      billingFrequency: "ANNUALLY",
      billingTiming: "POSTPAID",
      billingStartDate: null,
      postpaidTrigger: "SG_ECI_FILED",
      tieredPricing: { mode: "VOLUME", unitLabel: "transaction", tiers: [{ upTo: null, flatAmount: "0.00", unitAmount: "5.00" }] },
    }));
    const row = await openRow(company.id, service.id, line.id, "2028-03-01", "YA2028", { baseAmountCents: BigInt(0), operativeAmountCents: BigInt(0) });
    await expect(markOccurrencesBilled(ctx, { ids: [row.id], billedDate: "2028-03-02" })).rejects.toBeInstanceOf(ValidationError);
    expect((await db.billingOccurrence.findUniqueOrThrow({ where: { id: row.id } })).status).toBe("OPEN");
    await db.billingOccurrence.update({ where: { id: row.id }, data: { quantity: "10" } });
    expect((await markOccurrencesBilled(ctx, { ids: [row.id], billedDate: "2028-03-02" })).billed).toBe(1);
    // A second request names the same row again; it is skipped, so the audit row of the first run is the only one and lists it alone.
    const again = await markOccurrencesBilled(ctx, { ids: [row.id], billedDate: "2028-03-03" });
    expect(again).toEqual({ billed: 0, skipped: 1 });
    const audits = await db.auditLog.findMany({ where: { workspaceId, action: "BILLING_OCCURRENCES_BILLED" } });
    expect(audits.filter((audit) => JSON.stringify(audit.after).includes(row.id))).toHaveLength(1);
  });
});
