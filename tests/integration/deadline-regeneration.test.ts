// @vitest-environment node
import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { sgToday } from "@/lib/deadlines/sg-today";
import { DEADLINE_RECONCILE_GRANTS } from "@/server/client-services/deadline-reconcile-grants";
import { loadNextDeadlineDays } from "@/server/client-services/load-next-deadline-days";
import { planServiceDeadlines } from "@/server/client-services/plan-service-deadlines";
import { reconcileWorkspaceDeadlines } from "@/server/client-services/reconcile-workspace-deadlines";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { PermissionError } from "@/lib/errors";
import { reconcileServiceDeadlines } from "@/server/client-services/reconcile-service-deadlines";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { regenerateDeadlines } from "../../scripts/deadlines/lib/regenerate-deadlines";
import type { RegenerationReport } from "../../scripts/deadlines/lib/regenerate-report-types";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { uniqueSuffix } from "./helpers/unique-suffix";

// The date engine is mocked: each deadline is due on its period end, so the dates are known.
vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    { key: "FILE", label: "File", dueDate: input.periodEnd, statutoryDueDate: input.periodEnd, milestones: [{ key: "FILE", label: "File", date: input.periodEnd }] },
  ]),
}));

// Attaching rule rows is opt-in, and needs services:update on top of the reconcile grants.
const ATTACH = { attachMissingRules: true };
const GRANTS = [...DEADLINE_RECONCILE_GRANTS, "services:update"];
const workspaceIds: string[] = [];
afterAll(async () => {
  for (const id of workspaceIds) await deleteTestWorkspace(db, id);
});

// A service in the shape an import leaves: the company has a year end, the service exists, but it has no rule rows and no deadlines.
async function importedFixture(label: string, start = "2023-01-01") {
  const ws = await createTestWorkspace(db, label);
  workspaceIds.push(ws.workspaceId);
  const ctx: Ctx = makeSystemCtx(ws.workspaceId, "Regeneration test", GRANTS);
  const catalog = await makeServiceCatalog(ws.workspaceId);
  // No required input, so a rule row made from the variant is ready to calculate.
  await db.deadlineRuleParameterDefinition.deleteMany({ where: { ruleVersionId: catalog.version.id } });
  const company = await db.company.create({
    data: {
      workspaceId: ws.workspaceId,
      uen: "T" + uniqueSuffix().slice(0, 8).toUpperCase() + "K",
      name: "Kopi Lane Holdings " + uniqueSuffix(),
      financialYearEndDay: 31,
      financialYearEndMonth: 12,
      incorporationDate: dayKeyToDbDate("2020-03-01"),
    },
  });
  const service = await db.clientService.create({
    data: {
      workspaceId: ws.workspaceId, companyId: company.id, serviceVariantId: catalog.variant.id, familyName: "Corporate secretarial",
      serviceName: "Annual compliance", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate(start), status: "ACTIVE", source: "MANUAL",
    },
  });
  return { ws, ctx, catalog, company, service };
}

describe("deadlines for a service copied in without rule rows", () => {
  it("makes the rule rows and the deadlines, links them to the service, and a second run adds nothing", async () => {
    const { ctx, service } = await importedFixture("regen-imported");
    expect(await db.clientServiceDeadlineRule.count({ where: { clientServiceId: service.id } })).toBe(0);
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(0);

    const first = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    expect(first.rulesAttached).toBe(1);
    expect(first.created).toBeGreaterThan(0);
    const rows = await db.deadlineOccurrence.findMany({ where: { clientServiceId: service.id } });
    expect(rows.length).toBe(first.created);
    expect(rows.every((r) => r.status === "OPEN" && r.ownershipScope === "SERVICE")).toBe(true);
    // Made after their due date, so whether they were filed is unknown.
    const today = sgToday().getTime();
    expect(rows.some((r) => r.operativeDueDate.getTime() < today)).toBe(true);
    expect(rows.every((r) => r.filingStatusUnconfirmed === (r.operativeDueDate.getTime() < today))).toBe(true);

    const second = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    expect(second).toMatchObject({ created: 0, redated: 0, cancelled: 0, rulesAttached: 0, linked: 0 });
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(rows.length);
  });

  it("leaves a rule switched off alone: a service with any rule row gets no new ones", async () => {
    const { ctx, service, catalog } = await importedFixture("regen-off");
    await db.clientServiceDeadlineRule.create({ data: { workspaceId: service.workspaceId, clientServiceId: service.id, ruleId: catalog.rule.id, enabled: false, applicabilityState: "APPLICABLE" } });
    const result = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    expect(result).toMatchObject({ rulesAttached: 0, created: 0 });
  });

  it("reads the same next deadline on the company list, the service list and the service filter", async () => {
    const { ctx, service, company } = await importedFixture("regen-displays");
    await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    const readCtx = makeSystemCtx(service.workspaceId, "Regeneration test", ["deadlines:read", "services:read"]);
    const next = (await loadNextDeadlineDays(readCtx, [service.id])).get(service.id);
    const byCompany = await listDeadlines(readCtx, { companyId: company.id, status: ["OPEN"], limit: 20 });
    const byService = await listDeadlines(readCtx, { serviceId: service.id, status: ["OPEN"], limit: 20 });
    expect(next?.day).toBeTruthy();
    expect(byCompany.rows[0]?.dueDay).toBe(next?.day);
    expect(byService.rows[0]?.dueDay).toBe(next?.day);
    expect(byCompany.rows[0]?.serviceName).toBe("Annual compliance");
  });

  it("links an existing service-less deadline for the same filing instead of making a second one, and never recreates a filed one", async () => {
    const { ctx, service, company, catalog } = await importedFixture("regen-adopt");
    await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    const plan = await planServiceDeadlines(ctx, service.id);
    const planned = plan.planned.occurrences.map((o) => ({ occ: o, cycle: plan.planned.cycles.find((c) => c.cycleKey === o.cycleKey)! }));
    expect(planned.length).toBeGreaterThanOrEqual(2);
    // Start again clean, then add two service-less rows as an import leaves them: one open, one filed.
    await db.deadlineOccurrence.deleteMany({ where: { clientServiceId: service.id } });
    await db.serviceCycle.deleteMany({ where: { clientServiceId: service.id } });
    const [openOne, filedOne] = planned;
    const make = async (entry: (typeof planned)[number], status: "OPEN" | "COMPLETED") => {
      const cycle = await db.serviceCycle.create({
        data: {
          workspaceId: service.workspaceId, companyId: company.id, ownershipScope: "COMPANY", ruleId: catalog.rule.id, ruleVersionId: catalog.version.id,
          periodKey: "IMPORTED-" + entry.cycle.periodKey, periodStart: entry.cycle.periodStart, periodEnd: entry.cycle.periodEnd, generationKey: "IMPORTED", origin: "RULE", evaluationHash: "x",
        },
      });
      return db.deadlineOccurrence.create({
        data: {
          workspaceId: service.workspaceId, companyId: company.id, ownershipScope: "COMPANY", cycleId: cycle.id, ruleVersionId: catalog.version.id, milestoneKey: entry.occ.milestoneKey,
          deadlineType: "STATUTORY", calculatedDueDate: entry.occ.dueDate, operativeDueDate: entry.occ.dueDate, status, completedAt: status === "COMPLETED" ? new Date() : null, origin: "RULE",
        },
      });
    };
    const open = await make(openOne!, "OPEN");
    const filed = await make(filedOne!, "COMPLETED");

    const result = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    expect(result.linked).toBe(1);
    expect(result.created).toBe(planned.length - 2);
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: open.id } })).deliveryClientServiceId).toBe(service.id);
    const filedAfter = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: filed.id } });
    expect(filedAfter).toMatchObject({ status: "COMPLETED", deliveryClientServiceId: null, clientServiceId: null });
    // No second row for either filing.
    expect(await db.deadlineOccurrence.count({ where: { companyId: company.id, milestoneKey: "FILE", operativeDueDate: openOne!.occ.dueDate } })).toBe(1);
    expect(await db.deadlineOccurrence.count({ where: { companyId: company.id, milestoneKey: "FILE", operativeDueDate: filedOne!.occ.dueDate } })).toBe(1);

    const readCtx = makeSystemCtx(service.workspaceId, "Regeneration test", ["deadlines:read", "services:read"]);
    const byService = await listDeadlines(readCtx, { serviceId: service.id, status: ["OPEN"], limit: 50 });
    expect(byService.rows.some((r) => r.id === open.id && r.serviceName === "Annual compliance")).toBe(true);
    const again = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    expect(again).toMatchObject({ created: 0, linked: 0, redated: 0, cancelled: 0 });
  });
});

describe("ordinary reconcile triggers never attach rules", () => {
  it("the workspace reconcile (the daily job's path) and a trigger leave a service with no rule rows alone", async () => {
    const { ws, service } = await importedFixture("regen-noattach");
    const ctx = makeSystemCtx(ws.workspaceId, "Daily job", [...DEADLINE_RECONCILE_GRANTS]);
    const totals = await reconcileWorkspaceDeadlines(ctx, {});
    expect(totals).toMatchObject({ services: 1, created: 0, rulesAttached: 0, linked: 0 });
    await triggerDeadlineReconcile(ws.workspaceId, { clientServiceId: service.id });
    await triggerDeadlineReconcile(ws.workspaceId, { companyId: service.companyId });
    expect(await db.clientServiceDeadlineRule.count({ where: { clientServiceId: service.id } })).toBe(0);
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "SERVICE_RULES_ATTACHED" } })).toBe(0);
  });

  it("attaching needs services:update as well as the reconcile grants", async () => {
    const { ws, service } = await importedFixture("regen-grant");
    const ctx = makeSystemCtx(ws.workspaceId, "No update grant", [...DEADLINE_RECONCILE_GRANTS]);
    await expect(reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.clientServiceDeadlineRule.count({ where: { clientServiceId: service.id } })).toBe(0);
  });

  it("does not attach a rule that has no published version, and the audit row lists the rule ids it did attach", async () => {
    const { ws, ctx, service, catalog } = await importedFixture("regen-unpub");
    const draftOnly = await db.deadlineRule.create({ data: { workspaceId: ws.workspaceId, code: "UNPUB_" + uniqueSuffix(), name: "Not published" } });
    await db.serviceVariantDeadlineRule.create({ data: { workspaceId: ws.workspaceId, serviceVariantId: catalog.variant.id, ruleId: draftOnly.id, parameterDefaults: {}, scheduleDefaults: [] } });
    const dry = await regenerateDeadlines(db, { apply: false, workspaceId: ws.workspaceId, writeReport: async () => undefined });
    expect(dry.services[0]?.reasons).toContain("RULE_NOT_PUBLISHED");
    expect(dry.services[0]?.rulesAttached).toBe(1);
    const result = await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    expect(result.rulesAttached).toBe(1);
    const rows = await db.clientServiceDeadlineRule.findMany({ where: { clientServiceId: service.id } });
    expect(rows.map((r) => r.ruleId)).toEqual([catalog.rule.id]);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.workspaceId, action: "SERVICE_RULES_ATTACHED" } });
    expect(audit.after).toMatchObject({ ruleIds: [catalog.rule.id] });
  });
});

describe("matching deadlines the company already holds", () => {
  // Rows shaped as an import leaves them: Oakcloud period keys, no service.
  async function plantRows(fixture: Awaited<ReturnType<typeof importedFixture>>) {
    const { service, company, catalog, ctx } = fixture;
    await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, ...ATTACH });
    const plan = await planServiceDeadlines(ctx, service.id);
    const planned = plan.planned.occurrences.map((o) => ({ occ: o, cycle: plan.planned.cycles.find((c) => c.cycleKey === o.cycleKey)! }));
    await db.deadlineOccurrence.deleteMany({ where: { clientServiceId: service.id } });
    await db.serviceCycle.deleteMany({ where: { clientServiceId: service.id } });
    const make = async (entry: (typeof planned)[number], opts: { periodKey: string; periodEnd?: Date; due?: Date; status?: "OPEN" | "COMPLETED"; responsibility?: boolean }) => {
      const cycle = await db.serviceCycle.create({
        data: {
          workspaceId: service.workspaceId, companyId: company.id, ownershipScope: "COMPANY", ruleId: catalog.rule.id, ruleVersionId: catalog.version.id,
          periodKey: opts.periodKey, periodStart: entry.cycle.periodStart, periodEnd: opts.periodEnd ?? entry.cycle.periodEnd, generationKey: "IMPORTED", origin: "RULE", evaluationHash: "x",
        },
      });
      const due = opts.due ?? entry.occ.dueDate;
      return db.deadlineOccurrence.create({
        data: {
          workspaceId: service.workspaceId, companyId: company.id, ownershipScope: "COMPANY", cycleId: cycle.id, ruleVersionId: catalog.version.id, milestoneKey: entry.occ.milestoneKey,
          deadlineType: "STATUTORY", calculatedDueDate: due, operativeDueDate: due, status: opts.status ?? "OPEN", completedAt: opts.status === "COMPLETED" ? new Date() : null, origin: "RULE",
          ...(opts.responsibility ? { filingResponsibility: "UNCONFIRMED", responsibilitySource: "PROJECTED" } : {}),
        },
      });
    };
    return { planned, make };
  }

  it("matches by period end date when the due date and the period key differ, and keeps the linked row as it was", async () => {
    const fx = await importedFixture("regen-keys");
    const { planned, make } = await plantRows(fx);
    const [a, b] = planned;
    // Oakcloud keys ("2023", "2024-Q3") and a due date a month off the planned one: only the period end date says it is the same filing.
    const shifted = new Date(a!.occ.dueDate.getTime() + 30 * 86_400_000);
    const rowA = await make(a!, { periodKey: "2023", due: shifted, responsibility: true });
    const rowB = await make(b!, { periodKey: "2024-Q3", due: shifted });
    const result = await reconcileServiceDeadlines(fx.ctx, { clientServiceId: fx.service.id });
    expect(result.linked).toBe(2);
    expect(result.created).toBe(planned.length - 2);
    const after = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: rowA.id } });
    expect(after).toMatchObject({ status: "OPEN", deliveryClientServiceId: fx.service.id, filingResponsibility: "OAKCLOUD", responsibilitySource: "PROJECTED" });
    expect(after.operativeDueDate.getTime()).toBe(shifted.getTime());
    expect(after.calculatedDueDate.getTime()).toBe(shifted.getTime());
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: rowB.id } })).deliveryClientServiceId).toBe(fx.service.id);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: fx.service.workspaceId, action: "SERVICE_DEADLINES_LINKED" } });
    expect(audit.after).toMatchObject({ linked: 2 });
    expect(JSON.stringify(audit.before)).toContain(rowA.id);
    // Once linked, the rows keep matching: nothing new, nothing changes.
    const again = await reconcileServiceDeadlines(fx.ctx, { clientServiceId: fx.service.id });
    expect(again).toMatchObject({ created: 0, linked: 0, redated: 0, cancelled: 0 });
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: rowA.id } })).operativeDueDate.getTime()).toBe(shifted.getTime());
  });

  it("holds back a planned deadline with a near miss instead of making a duplicate, and lists it in the dry run", async () => {
    const fx = await importedFixture("regen-near");
    const { planned, make } = await plantRows(fx);
    const near = await make(planned[0]!, {
      periodKey: "OLD-1",
      periodEnd: new Date(planned[0]!.cycle.periodEnd.getTime() - 400 * 86_400_000),
      due: new Date(planned[0]!.occ.dueDate.getTime() + 3 * 86_400_000),
    });
    const dry = await regenerateDeadlines(db, { apply: false, workspaceId: fx.service.workspaceId, writeReport: async () => undefined });
    expect(dry.services[0]).toMatchObject({ nearMissIds: [near.id], created: planned.length - 1, linked: 0 });
    expect(dry.services[0]?.reasons).toContain("CLOSE_MATCHES_HELD_BACK");
    const result = await reconcileServiceDeadlines(fx.ctx, { clientServiceId: fx.service.id });
    expect(result.created).toBe(planned.length - 1);
    expect(result.warnings.some((w) => w.includes("held back"))).toBe(true);
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: near.id } })).deliveryClientServiceId).toBeNull();
  });

  it("does not take a deadline another service delivers, and counts a link once across services in the dry run", async () => {
    const fx = await importedFixture("regen-two");
    const { planned, make } = await plantRows(fx);
    const row = await make(planned[0]!, { periodKey: "2023" });
    const second = await db.clientService.create({
      data: {
        workspaceId: fx.service.workspaceId, companyId: fx.company.id, serviceVariantId: fx.catalog.variant.id, familyName: "Corporate secretarial",
        serviceName: "Second", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2023-01-01"), status: "ACTIVE", source: "MANUAL",
      },
    });
    await db.clientServiceDeadlineRule.create({ data: { workspaceId: fx.service.workspaceId, clientServiceId: second.id, ruleId: fx.catalog.rule.id, enabled: true, applicabilityState: "APPLICABLE" } });
    const dry = await regenerateDeadlines(db, { apply: false, workspaceId: fx.service.workspaceId, writeReport: async () => undefined });
    expect(dry.totals.linked).toBe(1);
    expect(dry.services.flatMap((s) => s.linkedIds)).toEqual([row.id]);
    await db.deadlineOccurrence.update({ where: { id: row.id }, data: { deliveryClientServiceId: second.id } });
    const result = await reconcileServiceDeadlines(fx.ctx, { clientServiceId: fx.service.id });
    expect(result.linked).toBe(0);
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: row.id } })).deliveryClientServiceId).toBe(second.id);
  });
});

describe("dry run counts follow the reconcile", () => {
  it("counts a worked-on open deadline as kept, and a reinstated one as created", async () => {
    const fx = await importedFixture("regen-counts");
    await reconcileServiceDeadlines(fx.ctx, { clientServiceId: fx.service.id, ...ATTACH });
    const rows = await db.deadlineOccurrence.findMany({ where: { clientServiceId: fx.service.id }, orderBy: { operativeDueDate: "asc" } });
    // One planned row is cancelled by an earlier reconcile (reinstatable); another is no longer planned but was worked on.
    await db.deadlineOccurrence.update({ where: { id: rows[0]!.id }, data: { status: "CANCELLED", cancellationReason: "No longer in the service plan." } });
    await db.deadlineOccurrence.update({ where: { id: rows[1]!.id }, data: { milestoneKey: "OLD", notes: "Chased the client" } });
    const dry = await regenerateDeadlines(db, { apply: false, workspaceId: fx.ws.workspaceId, writeReport: async () => undefined });
    const entry = dry.services[0]!;
    const result = await reconcileServiceDeadlines(fx.ctx, { clientServiceId: fx.service.id });
    expect(entry).toMatchObject({ created: result.created, redated: result.redated, cancelled: result.cancelled, kept: result.kept });
    expect(result.kept).toBe(1);
    expect(result.created).toBeGreaterThanOrEqual(2);
    const reinstated = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: rows[0]!.id } });
    expect(reinstated.status).toBe("OPEN");
    expect(reinstated.filingStatusUnconfirmed).toBe(reinstated.operativeDueDate.getTime() < sgToday().getTime());
  });
});

describe("regenerate-deadlines script", () => {
  const reports: RegenerationReport[] = [];
  const writeReport = async (r: RegenerationReport) => {
    reports.push(JSON.parse(JSON.stringify(r)) as RegenerationReport);
  };

  it("a dry run reports what would happen and changes nothing; apply does it once; a second apply adds nothing; filed rows are untouched", async () => {
    const { ws, service, company } = await importedFixture("regen-script");
    // A second company with a year end and no service: reported, not generated for.
    const lonely = await db.company.create({
      data: { workspaceId: ws.workspaceId, uen: "T" + uniqueSuffix().slice(0, 8).toUpperCase() + "L", name: "Lonely " + uniqueSuffix(), financialYearEndDay: 30, financialYearEndMonth: 6 },
    });
    const before = { rules: await db.clientServiceDeadlineRule.count({ where: { workspaceId: ws.workspaceId } }), deadlines: await db.deadlineOccurrence.count({ where: { workspaceId: ws.workspaceId } }) };

    const dry = await regenerateDeadlines(db, { apply: false, workspaceId: ws.workspaceId, writeReport });
    expect(dry).toMatchObject({ mode: "dry-run", state: "plan", servicesChecked: 1 });
    expect(dry.services[0]).toMatchObject({ clientServiceId: service.id, rulesAttached: 1 });
    expect(dry.services[0]!.created).toBeGreaterThan(0);
    expect(dry.companiesWithYearEndAndNoActiveService.ids).toEqual([lonely.id]);
    expect(await db.clientServiceDeadlineRule.count({ where: { workspaceId: ws.workspaceId } })).toBe(before.rules);
    expect(await db.deadlineOccurrence.count({ where: { workspaceId: ws.workspaceId } })).toBe(before.deadlines);
    expect(JSON.stringify(dry)).not.toContain("Kopi Lane");

    const applied = await regenerateDeadlines(db, { apply: true, workspaceId: ws.workspaceId, writeReport });
    expect(applied).toMatchObject({ mode: "apply", state: "committed", committedWorkspaceIds: [ws.workspaceId] });
    expect(applied.totals.created).toBe(dry.totals.created);
    const made = await db.deadlineOccurrence.findMany({ where: { clientServiceId: service.id } });
    expect(made.length).toBe(dry.totals.created);
    expect(await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "DEADLINES_REGENERATED" } })).toBe(1);

    const filed = made[0]!;
    await db.deadlineOccurrence.update({ where: { id: filed.id }, data: { status: "COMPLETED", completedAt: new Date() } });
    const again = await regenerateDeadlines(db, { apply: true, workspaceId: ws.workspaceId, writeReport });
    expect(again.totals).toMatchObject({ created: 0, linked: 0, rulesAttached: 0, redated: 0, cancelled: 0 });
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: service.id } })).toBe(made.length);
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: filed.id } })).status).toBe("COMPLETED");
    expect(company.id).toBeTruthy();
  });

  it("gives a reason code for a service whose variant has no rules", async () => {
    const { ws, service, catalog } = await importedFixture("regen-norules");
    await db.serviceVariantDeadlineRule.deleteMany({ where: { serviceVariantId: catalog.variant.id } });
    const dry = await regenerateDeadlines(db, { apply: false, workspaceId: ws.workspaceId, writeReport });
    expect(dry.services.find((s) => s.clientServiceId === service.id)?.reasons).toEqual(["NO_RULES_ON_VARIANT"]);
    expect(dry.totals.created).toBe(0);
  });
});
