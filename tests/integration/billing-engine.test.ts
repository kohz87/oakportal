
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { billingReconcileJob, BILLING_RECONCILE_GRANTS } from "@/lib/jobs/jobs/billing-reconcile";
import type { JobContext } from "@/lib/jobs/types";
import { applyDefaultFeeLines } from "@/server/billing/apply-default-fee-lines";
import { createFeeTemplate } from "@/server/billing/fee-templates/create-fee-template";
import { listFeeTemplates } from "@/server/billing/fee-templates/list-fee-templates";
import { updateFeeTemplate } from "@/server/billing/fee-templates/update-fee-template";
import { deleteFeeTemplate } from "@/server/billing/fee-templates/delete-fee-template";
import { createFeeLine } from "@/server/billing/fee-lines/create-fee-line";
import { updateFeeLine } from "@/server/billing/fee-lines/update-fee-line";
import { removeFeeLine } from "@/server/billing/fee-lines/remove-fee-line";
import { listFeeLines } from "@/server/billing/fee-lines/list-fee-lines";
import { generateBillingOccurrences } from "@/server/billing/generate/generate-billing-occurrences";
import { listBillingOccurrences } from "@/server/billing/list/list-billing-occurrences";
import { markOccurrencesBilled } from "@/server/billing/mutate/mark-occurrences-billed";
import { waiveOccurrence } from "@/server/billing/mutate/waive-occurrence";
import { reopenOccurrence } from "@/server/billing/mutate/reopen-occurrence";
import { deferOccurrence } from "@/server/billing/mutate/defer-occurrence";
import { enterOccurrenceQuantity } from "@/server/billing/mutate/enter-occurrence-quantity";
import { reconcileBillingCoverage } from "@/server/billing/coverage/reconcile-billing-coverage";
import { listBillingCoverage } from "@/server/billing/coverage/list-billing-coverage";
import { listOutsideEngagement } from "@/server/billing/outside/list-outside-engagement";
import { reconcileBilling } from "@/server/billing/reconcile/reconcile-billing";
import { exportBillingCsv } from "@/server/billing/export/export-billing-csv";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { uniqueSuffix } from "./helpers/unique-suffix";

vi.mock("@/lib/workspace/list-active-workspace-ids", () => ({ listActiveWorkspaceIds: vi.fn() }));

const GRANTS = [
  "billing:read", "billing:create", "billing:update", "billing:delete",
  "catalog:read", "catalog:create", "catalog:update", "catalog:delete",
];

let workspaceId = "";
let ctx: Ctx;
const agent: Ctx = { userId: null, workspaceId: "", roleId: null, actor: "agent", channel: "mcp", actorName: "Score" };

beforeAll(async () => {
  const created = await createTestWorkspace(db, "billing");
  workspaceId = created.workspaceId;
  ctx = makeSystemCtx(workspaceId, "Billing test", GRANTS);
  agent.workspaceId = workspaceId;
});

afterAll(async () => {
  if (!workspaceId) return;
  await deleteTestWorkspace(db, workspaceId);
});

// A family and a variant with no deadline rule (the rule helper is used only for the filing fixture).
async function makeVariant(): Promise<{ variant: { id: string } }> {
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Corporate secretarial" } });
  const variant = await db.serviceVariant.create({
    data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual compliance", serviceCadence: "ANNUALLY" },
  });
  return { variant };
}

// A company with one ANNUALLY service on a variant; made-up names only.
async function makeService(variantId: string, startDate = "2025-04-01") {
  const suffix = uniqueSuffix();
  const company = await db.company.create({
    data: { workspaceId, uen: "T" + suffix.slice(0, 8).toUpperCase() + "K", name: "Kopi Lane Holdings Pte. Ltd. " + suffix },
  });
  const service = await db.clientService.create({
    data: {
      workspaceId,
      companyId: company.id,
      serviceVariantId: variantId,
      familyName: "Corporate Secretarial",
      serviceName: "Corporate Secretarial Services",
      serviceCadence: "ANNUALLY",
      startDate: dayKeyToDbDate(startDate),
      billingDisposition: "CONFIGURED",
    },
  });
  return { company, service };
}

describe("fee templates", () => {
  it("creates, lists, changes and removes default fees on a variant", async () => {
    const { variant } = await makeVariant();
    const { id } = await createFeeTemplate(ctx, {
      variantId: variant.id,
      description: "Annual secretarial fee",
      defaultAmount: "220.00",
      billingFrequency: "ANNUALLY",
      billingTiming: "PREPAID",
    });
    let rows = await listFeeTemplates(ctx, variant.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.defaultAmount).toBe("220.00");

    await updateFeeTemplate(ctx, {
      id,
      description: "Annual secretarial fee (revised)",
      defaultAmount: "240.00",
      billingFrequency: "ANNUALLY",
      billingTiming: "PREPAID",
      currency: "SGD",
      displayOrder: 0,
    });
    rows = await listFeeTemplates(ctx, variant.id);
    expect(rows[0]!.description).toBe("Annual secretarial fee (revised)");
    expect(rows[0]!.defaultAmount).toBe("240.00");

    await deleteFeeTemplate(ctx, id);
    expect(await listFeeTemplates(ctx, variant.id)).toHaveLength(0);
  });

  it("refuses a postpaid fee with no filing, tiers on a prepaid fee, and any agent change", async () => {
    const { variant } = await makeVariant();
    await expect(createFeeTemplate(ctx, {
      variantId: variant.id, description: "Tax fee", defaultAmount: "1500", billingFrequency: "ANNUALLY", billingTiming: "POSTPAID",
    })).rejects.toBeInstanceOf(ValidationError);
    await expect(createFeeTemplate(ctx, {
      variantId: variant.id,
      description: "Tiered",
      defaultAmount: null,
      billingFrequency: "ANNUALLY",
      billingTiming: "PREPAID",
      tieredPricing: { mode: "VOLUME", unitLabel: "transaction", tiers: [{ upTo: null, flatAmount: "0", unitAmount: "1" }] },
    })).rejects.toBeInstanceOf(ValidationError);
    await expect(createFeeTemplate(agent, {
      variantId: variant.id, description: "Agent fee", defaultAmount: "10", billingFrequency: "ANNUALLY", billingTiming: "PREPAID",
    })).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("default fee lines and generation", () => {
  it("copies the variant's defaults once, and generates occurrences idempotently", async () => {
    const { variant } = await makeVariant();
    await createFeeTemplate(ctx, {
      variantId: variant.id, description: "Annual secretarial fee", defaultAmount: "220.00", billingFrequency: "ANNUALLY", billingTiming: "PREPAID",
    });
    const { company, service } = await makeService(variant.id, "2025-04-01");

    const created = await getScopedDb(ctx).$transaction((scoped) => applyDefaultFeeLines(scoped, ctx, { clientServiceId: service.id }));
    expect(created).toBe(1);
    expect(await getScopedDb(ctx).$transaction((scoped) => applyDefaultFeeLines(scoped, ctx, { clientServiceId: service.id }))).toBe(0);
    const lines = await listFeeLines(ctx, service.id);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.billingStartDate).toBe("2025-04-01");

    const first = await generateBillingOccurrences(ctx, { from: "2025-01-01", to: "2026-12-31" });
    expect(first.created).toBeGreaterThanOrEqual(2);
    const second = await generateBillingOccurrences(ctx, { from: "2025-01-01", to: "2026-12-31" });
    expect(second.created).toBe(0);

    const list = await listBillingOccurrences(ctx, { tab: "open", companyId: company.id });
    expect(list.items.map((item) => item.billingPeriodKey)).toEqual(["2025", "2026"]);
    expect(list.items[0]!.amountCents).toBe(22000);
    expect(list.counts.open).toBe(2);
  });

  it("marks billed, waives, reopens and defers, and refuses changes that do not fit the status", async () => {
    const { variant } = await makeVariant();
    await createFeeTemplate(ctx, {
      variantId: variant.id, description: "Annual fee", defaultAmount: "100", billingFrequency: "ANNUALLY", billingTiming: "PREPAID",
    });
    const { company, service } = await makeService(variant.id, "2025-04-01");
    await getScopedDb(ctx).$transaction((scoped) => applyDefaultFeeLines(scoped, ctx, { clientServiceId: service.id }));
    await generateBillingOccurrences(ctx, { from: "2025-01-01", to: "2026-12-31" });
    const open = (await listBillingOccurrences(ctx, { tab: "open", companyId: company.id })).items;
    expect(open).toHaveLength(2);

    const billed = await markOccurrencesBilled(ctx, { ids: [open[0]!.id], billedDate: "2025-04-02", externalReference: "INV-TEST-1" });
    expect(billed).toEqual({ billed: 1, skipped: 0 });
    await expect(waiveOccurrence(ctx, { id: open[0]!.id, reason: "Too late" })).rejects.toBeInstanceOf(ConflictError);
    await waiveOccurrence(ctx, { id: open[1]!.id, reason: "Goodwill after a late filing" });

    const waived = await listBillingOccurrences(ctx, { tab: "waived", companyId: company.id });
    expect(waived.items.map((item) => item.id)).toEqual([open[1]!.id]);
    await reopenOccurrence(ctx, { id: open[0]!.id });
    const reopened = await listBillingOccurrences(ctx, { tab: "open", companyId: company.id });
    expect(reopened.items.map((item) => item.id)).toContain(open[0]!.id);

    await deferOccurrence(ctx, { id: open[0]!.id, date: "2099-06-01", reason: "Client asked to wait" });
    const deferred = await listBillingOccurrences(ctx, { tab: "open", companyId: company.id });
    expect(deferred.items.find((item) => item.id === open[0]!.id)?.expectedDate).toBe("2099-06-01");

    // A defer must move the date later than where it stands now.
    await expect(deferOccurrence(ctx, { id: open[0]!.id, date: "2099-06-01", reason: "Same day again" })).rejects.toMatchObject({ fieldErrors: { date: ["Choose a date after the current expected date."] } });
    await expect(deferOccurrence(ctx, { id: open[0]!.id, date: "2099-05-01", reason: "Earlier day" })).rejects.toBeInstanceOf(ValidationError);

    const searched = await listBillingOccurrences(ctx, { tab: "all", q: "Kopi Lane", companyId: company.id });
    expect(searched.items).toHaveLength(2);

    const csv = await exportBillingCsv(ctx, { companyId: company.id, tab: "all" });
    expect(csv.body.split("\r\n")[0]).toBe("Company,Service,Fee line,Period,Expected date,Amount,Currency,Status,Status code,Billed date,Invoice reference");
    expect(csv.rowCount).toBe(2);
  });

  it("reprices open future occurrences when the fee line changes, and cancels them when it is removed", async () => {
    const { variant } = await makeVariant();
    const { company, service } = await makeService(variant.id, "2028-04-01");
    const line = await createFeeLine(ctx, {
      clientServiceId: service.id,
      description: "Annual fee",
      amount: "100",
      billingFrequency: "ANNUALLY",
      billingTiming: "PREPAID",
      billingStartDate: "2028-04-01",
      displayOrder: 0,
    });
    await generateBillingOccurrences(ctx, { from: "2028-01-01", to: "2029-12-31" });
    expect((await listBillingOccurrences(ctx, { tab: "open", companyId: company.id })).items.map((item) => item.amountCents)).toEqual([10000, 10000]);

    await updateFeeLine(ctx, {
      id: line.id,
      description: "Annual fee",
      amount: "120",
      billingFrequency: "ANNUALLY",
      billingTiming: "PREPAID",
      billingStartDate: "2028-04-01",
      displayOrder: 0,
    });
    const repriced = await generateBillingOccurrences(ctx, { from: "2028-01-01", to: "2029-12-31" });
    expect(repriced.recalculated).toBe(2);
    expect((await listBillingOccurrences(ctx, { tab: "open", companyId: company.id })).items.map((item) => item.amountCents)).toEqual([12000, 12000]);

    await removeFeeLine(ctx, { id: line.id, reason: "Client stopped this fee" });
    expect(await db.billingOccurrence.count({ where: { feeLineId: line.id, status: "CANCELLED" } })).toBe(2);
    expect((await listBillingOccurrences(ctx, { tab: "open", companyId: company.id })).items).toHaveLength(0);
    // The Cancelled tab lists them, and the tab counts add up to the All count.
    const cancelled = await listBillingOccurrences(ctx, { tab: "cancelled", companyId: company.id });
    expect(cancelled.items).toHaveLength(2);
    expect(cancelled.counts.cancelled).toBe(2);
    expect(cancelled.counts.open + cancelled.counts.billed + cancelled.counts.waived + cancelled.counts.cancelled).toBe(cancelled.counts.all);
  });

  it("prices a tiered postpaid occurrence from the quantity entered", async () => {
    const { variant } = await makeVariant();
    const { company, service } = await makeService(variant.id, "2025-04-01");
    const line = await createFeeLine(ctx, {
      clientServiceId: service.id,
      description: "Transactions",
      amount: "0",
      billingFrequency: "ANNUALLY",
      billingTiming: "POSTPAID",
      postpaidTrigger: "SG_ECI_FILED",
      tieredPricing: {
        mode: "VOLUME",
        unitLabel: "transaction",
        tiers: [{ upTo: "100", flatAmount: "800.00", unitAmount: "0.00" }, { upTo: null, flatAmount: "0.00", unitAmount: "5.00" }],
      },
      displayOrder: 0,
    });
    const row = await db.billingOccurrence.create({
      data: {
        workspaceId,
        companyId: company.id,
        clientServiceId: service.id,
        feeLineId: line.id,
        billingPeriodKey: "YA2024",
        scheduleEntryKey: "postpaid",
        generationKey: "postpaid-" + line.id,
        calculatedExpectedDate: dayKeyToDbDate("2025-03-01"),
        operativeExpectedDate: dayKeyToDbDate("2025-03-01"),
        baseAmountCents: BigInt(0),
        baseCurrency: "SGD",
        operativeAmountCents: BigInt(0),
        operativeCurrency: "SGD",
        status: "OPEN",
      },
    });
    const priced = await enterOccurrenceQuantity(ctx, { id: row.id, quantity: "250" });
    expect(priced.amountCents).toBe(125000);
    const listed = await listBillingOccurrences(ctx, { tab: "open", companyId: company.id });
    expect(listed.items[0]!.quantity).toBe("250");
    expect(listed.items[0]!.isTiered).toBe(true);
  });
});

describe("coverage, filings, outside work and the nightly run", () => {
  it("opens a coverage issue for a service with no fee line and resolves it when a fee line is added", async () => {
    const { variant } = await makeVariant();
    const { service } = await makeService(variant.id, "2025-04-01");
    await reconcileBillingCoverage(ctx);
    const opened = await db.billingCoverageIssue.findFirst({
      where: { workspaceId, clientServiceId: service.id, type: "MISSING_FEE_LINES", resolvedAt: null },
    });
    expect(opened).not.toBeNull();
    const banner = await listBillingCoverage(ctx);
    expect(banner.servicesWithoutSchedule).toBeGreaterThanOrEqual(1);

    await createFeeLine(ctx, {
      clientServiceId: service.id,
      description: "Annual fee",
      amount: "300",
      billingFrequency: "ANNUALLY",
      billingTiming: "PREPAID",
      billingStartDate: "2025-04-01",
      displayOrder: 0,
    });
    await reconcileBillingCoverage(ctx);
    expect(await db.billingCoverageIssue.findFirst({ where: { id: opened!.id, resolvedAt: { not: null } } })).not.toBeNull();
  });

  it("bills a Form C postpaid fee once the filing is completed, keyed by year of assessment", async () => {
    // A rule with the Form C code, a cycle for the year to 31 Dec 2025 and a completed filing on 1 Jun 2026.
    const catalog = await makeServiceCatalog(workspaceId);
    await db.deadlineRule.update({ where: { id: catalog.rule.id }, data: { code: "SG_FORM_C" } });
    const { company, service } = await makeService(catalog.variant.id, "2025-01-01");
    const cycle = await db.serviceCycle.create({
      data: {
        workspaceId,
        companyId: company.id,
        ruleId: catalog.rule.id,
        ruleVersionId: catalog.version.id,
        periodKey: "2025",
        periodStart: dayKeyToDbDate("2025-01-01"),
        periodEnd: dayKeyToDbDate("2025-12-31"),
        generationKey: "fixture-" + uniqueSuffix(),
        origin: "RULE",
        evaluationHash: "0".repeat(64),
      },
    });
    await db.deadlineOccurrence.create({
      data: {
        workspaceId,
        companyId: company.id,
        cycleId: cycle.id,
        ruleVersionId: catalog.version.id,
        milestoneKey: "form-c-due",
        deadlineType: "STATUTORY",
        calculatedDueDate: dayKeyToDbDate("2026-11-30"),
        operativeDueDate: dayKeyToDbDate("2026-11-30"),
        status: "COMPLETED",
        completedAt: new Date("2026-06-01T02:00:00Z"),
      },
    });
    const line = await createFeeLine(ctx, {
      clientServiceId: service.id,
      description: "Annual corporate tax fee",
      amount: "1500",
      billingFrequency: "ANNUALLY",
      billingTiming: "POSTPAID",
      postpaidTrigger: "SG_FORM_C_FILED",
      displayOrder: 0,
    });
    await generateBillingOccurrences(ctx, { from: "2026-01-01", to: "2026-12-31" });
    const rows = (await listBillingOccurrences(ctx, { tab: "all", companyId: company.id })).items.filter((item) => item.feeLineId === line.id);
    expect(rows.map((item) => [item.billingPeriodKey, item.amountCents, item.status, item.timing])).toEqual([["YA2026", 150000, "OPEN", "POSTPAID"]]);
  });

  it("finds outside work, searches, and runs the nightly reconcile through the job", async () => {
    const outside = await listOutsideEngagement(ctx, "2026-11-27");
    expect(Array.isArray(outside)).toBe(true);
    const agentDenied = await listBillingOccurrences(agent, { tab: "open" }).then(() => false, (err: unknown) => err instanceof PermissionError);
    expect(agentDenied).toBe(true); // a grant-less agent has no billing read either

    const agentWrite = waiveOccurrence(agent, { id: "missing", reason: "Agent wants this" });
    await expect(agentWrite).rejects.toBeInstanceOf(PermissionError);

    const result = await reconcileBilling(makeSystemCtx(workspaceId, "Billing reconcile", BILLING_RECONCILE_GRANTS), "2026-11-27");
    expect(result.coverage.open).toBeGreaterThanOrEqual(0);

    vi.mocked(listActiveWorkspaceIds).mockResolvedValue([workspaceId]);
    const jobCtx: JobContext = { runId: "test-run", log: { debug() {}, info() {}, warn() {}, error() {} } };
    const summary = await billingReconcileJob(jobCtx);
    expect(summary).toContain("Billing reconciled in 1 workspaces");
  });
});
