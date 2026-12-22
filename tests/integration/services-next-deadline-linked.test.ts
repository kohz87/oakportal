// @vitest-environment node
import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { DEADLINE_RECONCILE_GRANTS } from "@/server/client-services/deadline-reconcile-grants";
import { listCompanyLevelDeadlines } from "@/server/client-services/list-company-level-deadlines";
import { loadNextDeadlineDays } from "@/server/client-services/load-next-deadline-days";
import { reconcileServiceDeadlines } from "@/server/client-services/reconcile-service-deadlines";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { uniqueSuffix } from "./helpers/unique-suffix";

// Each deadline is due on its period end, so the dates are known.
vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    { key: "FILE", label: "File", dueDate: input.periodEnd, statutoryDueDate: input.periodEnd, milestones: [{ key: "FILE", label: "File", date: input.periodEnd }] },
  ]),
}));

const GRANTS = [...DEADLINE_RECONCILE_GRANTS, "services:update"];
const workspaceIds: string[] = [];
afterAll(async () => {
  for (const id of workspaceIds) await deleteTestWorkspace(db, id);
});

async function fixture(label: string) {
  const ws = await createTestWorkspace(db, label);
  workspaceIds.push(ws.workspaceId);
  const ctx: Ctx = makeSystemCtx(ws.workspaceId, "Next deadline test", GRANTS);
  const catalog = await makeServiceCatalog(ws.workspaceId);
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
  const base = { workspaceId: ws.workspaceId, companyId: company.id, serviceVariantId: catalog.variant.id, familyName: "Corporate secretarial", serviceCadence: "ANNUALLY" as const, startDate: dayKeyToDbDate("2023-01-01"), status: "ACTIVE" as const, source: "MANUAL" as const };
  const service = await db.clientService.create({ data: { ...base, serviceName: "Annual compliance" } });
  const other = await db.clientService.create({ data: { ...base, serviceName: "Bookkeeping" } });
  await reconcileServiceDeadlines(ctx, { clientServiceId: service.id, attachMissingRules: true });
  // "other" runs a different rule, so only rule matching keeps it from showing the company's filing of the first rule.
  const otherRule = await db.deadlineRule.create({ data: { workspaceId: ws.workspaceId, code: "OTHER_" + uniqueSuffix(), name: "Bookkeeping review" } });
  await db.clientServiceDeadlineRule.create({ data: { workspaceId: ws.workspaceId, clientServiceId: other.id, ruleId: otherRule.id, enabled: true } });
  const read = makeSystemCtx(ws.workspaceId, "Next deadline test", ["deadlines:read", "services:read"]);
  return { ctx, read, service, other, company, base, catalog };
}

describe("loadNextDeadlineDays", () => {
  it("reads a deadline the service owns, and one only linked through deliveryClientServiceId (the shape a live regenerate leaves)", async () => {
    const { read, service } = await fixture("next-linked");
    const owned = (await loadNextDeadlineDays(read, [service.id])).get(service.id);
    expect(owned).toMatchObject({ linked: true });
    expect(owned?.day).toBeTruthy();

    await db.deadlineOccurrence.updateMany({ where: { companyId: service.companyId }, data: { clientServiceId: null, deliveryClientServiceId: service.id, ownershipScope: "COMPANY" } });
    const delivered = (await loadNextDeadlineDays(read, [service.id])).get(service.id);
    expect(delivered).toMatchObject({ day: owned?.day, linked: true });
  });

  it("falls back to the client's unlinked deadline for a rule the service runs, marked not linked", async () => {
    const { read, service, other } = await fixture("next-fallback");
    const owned = (await loadNextDeadlineDays(read, [service.id])).get(service.id);
    await db.deadlineOccurrence.updateMany({ where: { companyId: service.companyId }, data: { clientServiceId: null, deliveryClientServiceId: null, ownershipScope: "COMPANY" } });
    const next = await loadNextDeadlineDays(read, [service.id, other.id]);
    expect(next.get(service.id)).toMatchObject({ day: owned?.day, linked: false });
    // A service that does not run that rule is not shown someone else's filing.
    expect(next.has(other.id)).toBe(false);
  });

  it("offers the fallback only for an enabled rule of a running service", async () => {
    const { read, service, base, catalog } = await fixture("next-gates");
    await db.deadlineOccurrence.updateMany({ where: { companyId: service.companyId }, data: { clientServiceId: null, deliveryClientServiceId: null, ownershipScope: "COMPANY" } });
    const same = { workspaceId: service.workspaceId, ruleId: catalog.rule.id };
    const disabled = await db.clientService.create({ data: { ...base, serviceName: "Switched off" } });
    await db.clientServiceDeadlineRule.create({ data: { ...same, clientServiceId: disabled.id, enabled: false } });
    const ended = await db.clientService.create({ data: { ...base, serviceName: "Ended", status: "ENDED" } });
    await db.clientServiceDeadlineRule.create({ data: { ...same, clientServiceId: ended.id, enabled: true } });
    const paused = await db.clientService.create({ data: { ...base, serviceName: "Paused", status: "PAUSED" } });
    await db.clientServiceDeadlineRule.create({ data: { ...same, clientServiceId: paused.id, enabled: true } });
    const next = await loadNextDeadlineDays(read, [service.id, disabled.id, ended.id, paused.id]);
    expect(next.get(service.id)).toMatchObject({ linked: false });
    expect(next.get(paused.id)).toMatchObject({ linked: false });
    expect(next.has(disabled.id)).toBe(false);
    expect(next.has(ended.id)).toBe(false);
    // The drawer matches the same way.
    expect((await listCompanyLevelDeadlines(read, { serviceId: service.id })).length).toBeGreaterThan(0);
    expect(await listCompanyLevelDeadlines(read, { serviceId: disabled.id })).toEqual([]);
    expect(await listCompanyLevelDeadlines(read, { serviceId: ended.id })).toEqual([]);
  });

  it("lists the client's unlinked open deadlines for the drawer, marked unlinked, and none for a service that runs another rule", async () => {
    const { read, service, other, catalog } = await fixture("next-drawer");
    await db.deadlineOccurrence.updateMany({ where: { companyId: service.companyId }, data: { clientServiceId: null, deliveryClientServiceId: null, ownershipScope: "COMPANY" } });
    const rows = await listCompanyLevelDeadlines(read, { serviceId: service.id, limit: 3 });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).toMatchObject({ unlinked: true, status: "OPEN", milestoneKey: "FILE", ruleName: catalog.rule.name });
    expect(await listCompanyLevelDeadlines(read, { serviceId: other.id })).toEqual([]);
  });

  it("does not offer a deadline another service delivers", async () => {
    const { read, service, other } = await fixture("next-other");
    await db.deadlineOccurrence.updateMany({ where: { companyId: service.companyId }, data: { clientServiceId: null, deliveryClientServiceId: other.id, ownershipScope: "COMPANY" } });
    expect((await loadNextDeadlineDays(read, [service.id])).has(service.id)).toBe(false);
    expect((await loadNextDeadlineDays(read, [other.id])).get(other.id)).toMatchObject({ linked: true });
  });
});
