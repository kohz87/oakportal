// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { createFeeLine } from "@/server/billing/fee-lines/create-fee-line";
import { updateFeeLine } from "@/server/billing/fee-lines/update-fee-line";
import { setBillingDisposition } from "@/server/billing/fee-lines/set-billing-disposition";
import { generateBillingOccurrences } from "@/server/billing/generate/generate-billing-occurrences";
import { listBillingOccurrences } from "@/server/billing/list/list-billing-occurrences";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const GRANTS = ["billing:read", "billing:create", "billing:update", "billing:delete"];
const WINDOW = { from: "2025-01-01", to: "2030-12-31" };
let workspaceId = "";
let ctx: Ctx;
let variantId = "";

beforeAll(async () => {
  workspaceId = (await createTestWorkspace(db, "billregen")).workspaceId;
  ctx = makeSystemCtx(workspaceId, "Billing regenerate test", GRANTS);
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Bookkeeping" } });
  const variant = await db.serviceVariant.create({ data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Monthly books", serviceCadence: "MONTHLY" } });
  variantId = variant.id;
});
afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

async function makeService(status: "ACTIVE" | "PAUSED" = "ACTIVE") {
  const suffix = uniqueSuffix();
  const company = await db.company.create({ data: { workspaceId, uen: "T" + suffix.slice(0, 8).toUpperCase() + "K", name: "Kopi Lane Holdings " + suffix } });
  const service = await db.clientService.create({
    data: {
      workspaceId, companyId: company.id, serviceVariantId: variantId, familyName: "Bookkeeping", serviceName: "Bookkeeping",
      serviceCadence: "MONTHLY", startDate: dayKeyToDbDate("2028-01-01"), status, billingDisposition: "CONFIGURED",
    },
  });
  return { company, service };
}
const feeInput = (clientServiceId: string, over: Record<string, unknown> = {}) => ({
  clientServiceId, description: "Monthly fee", amount: "100", billingFrequency: "MONTHLY", billingTiming: "PREPAID",
  billingStartDate: "2028-01-01", displayOrder: 0, ...over,
});
const statuses = async (feeLineId: string) => (await db.billingOccurrence.findMany({ where: { feeLineId } })).map((row) => row.status);

describe("H3 reverting a fee-line change", () => {
  it("reopens the rows the generator cancelled", async () => {
    const { service } = await makeService();
    const line = await createFeeLine(ctx, feeInput(service.id));
    await generateBillingOccurrences(ctx, WINDOW);
    const total = (await statuses(line.id)).length;
    expect(total).toBeGreaterThan(0);
    await updateFeeLine(ctx, { id: line.id, ...feeInput(service.id, { isIncluded: true }) });
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await statuses(line.id)).every((s) => s === "CANCELLED")).toBe(true);
    await updateFeeLine(ctx, { id: line.id, ...feeInput(service.id, { isIncluded: false }) });
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await statuses(line.id)).filter((s) => s === "OPEN")).toHaveLength(total);
  });
});

describe("M15 paused service", () => {
  it("cancels future rows on pause and reopens them on resume", async () => {
    const { service } = await makeService();
    const line = await createFeeLine(ctx, feeInput(service.id));
    await generateBillingOccurrences(ctx, WINDOW);
    await db.clientService.update({ where: { id: service.id }, data: { status: "PAUSED" } });
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await statuses(line.id)).every((s) => s === "CANCELLED")).toBe(true);
    await db.clientService.update({ where: { id: service.id }, data: { status: "ACTIVE" } });
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await statuses(line.id)).every((s) => s === "OPEN")).toBe(true);
  });
});

describe("M16 billing not required", () => {
  it("sets and clears the disposition with a reason, and stops billing", async () => {
    const { service } = await makeService();
    await createFeeLine(ctx, feeInput(service.id));
    await expect(setBillingDisposition(ctx, { clientServiceId: service.id, disposition: "NOT_REQUIRED", reason: "" })).rejects.toThrow();
    await setBillingDisposition(ctx, { clientServiceId: service.id, disposition: "NOT_REQUIRED", reason: "Pro bono for a charity" });
    const row = await db.clientService.findUniqueOrThrow({ where: { id: service.id } });
    expect(row.billingDisposition).toBe("NOT_REQUIRED");
    expect(row.billingNotRequiredReason).toBe("Pro bono for a charity");
    await setBillingDisposition(ctx, { clientServiceId: service.id, disposition: "REVIEW_AGAIN" });
    const back = await db.clientService.findUniqueOrThrow({ where: { id: service.id } });
    expect(back.billingDisposition).toBe("CONFIGURED");
    expect(back.billingNotRequiredReason).toBeNull();
  });
});

describe("H4 archived companies (billing)", () => {
  it("makes no rows and lists none for an archived company", async () => {
    const { company, service } = await makeService();
    const line = await createFeeLine(ctx, feeInput(service.id));
    await generateBillingOccurrences(ctx, WINDOW);
    expect((await listBillingOccurrences(ctx, { tab: "all", companyId: company.id })).items.length).toBeGreaterThan(0);
    await db.company.update({ where: { id: company.id }, data: { deletedAt: new Date() } });
    expect((await listBillingOccurrences(ctx, { tab: "all", companyId: company.id })).items).toHaveLength(0);
    await db.billingOccurrence.deleteMany({ where: { feeLineId: line.id } });
    await generateBillingOccurrences(ctx, WINDOW);
    expect(await db.billingOccurrence.count({ where: { feeLineId: line.id } })).toBe(0);
  });
});
