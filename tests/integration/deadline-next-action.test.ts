import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { plainBoxHint } from "@/components/score/home/plain-box-hint";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { loadRosterSignals } from "@/server/client-services/load-roster-signals";
import { createCompany } from "@/server/companies/create-company";
import { countOverdueDeadlines } from "@/server/deadlines/count-overdue-deadlines";
import { makeHomeClock } from "@/server/home/home-clock";
import { loadOverdueDeadlineItems } from "@/server/home/load-overdue-deadline-items";
import { loadStartHereScore } from "@/server/home/load-start-here-score";
import { markDeadlineFiledProposalTool } from "@/server/mcp/tools/mark-deadline-filed-proposal";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    { key: "FILE", label: "File", dueDate: input.periodEnd, statutoryDueDate: input.periodEnd, milestones: [{ key: "FILE", label: "File", date: input.periodEnd }] },
  ]),
}));

const GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"], ["companies", "READ"], ["services", "CREATE"], ["services", "READ"], ["deadlines", "CREATE"], ["deadlines", "READ"], ["deadlines", "UPDATE"],
  ["intake", "READ"],
];

function dayOffset(days: number): Date {
  return new Date(Date.parse(storedDayKey(sgToday()) + "T00:00:00.000Z") + days * 86_400_000);
}

// Four past-due deadlines, oldest first: a provisional period, an unknown filing status, the client files, and a clean one.
const SEEDS: { offset: number; data: { periodProvisional?: boolean; filingStatusUnconfirmed?: boolean; filingResponsibility?: "CLIENT" } }[] = [
  { offset: -20, data: { periodProvisional: true } },
  { offset: -15, data: { filingStatusUnconfirmed: true } },
  { offset: -10, data: { filingResponsibility: "CLIENT" } },
  { offset: -5, data: {} },
];

let workspaceId = "";
let ctx: Ctx;
let companyId = "";
let serviceId = "";
let deadlineIds: string[] = [];

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  const ws = await makeWorkspace("dl-next-action");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "202699004K", name: "Harbourline Logistics" });
  companyId = company.id;
  const catalog = await makeServiceCatalog(ws.id);
  const assigned = await assignServiceVariant(ctx, { companyId, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } });
  serviceId = (assigned as { service: { id: string } }).service.id;
  await generateServiceCycles(ctx, { clientServiceId: serviceId });
  const first = await db.deadlineOccurrence.findFirstOrThrow({ where: { workspaceId, clientServiceId: serviceId } });
  await db.deadlineOccurrence.deleteMany({ where: { workspaceId, id: { not: first.id } } });
  for (const [index, seed] of SEEDS.entries()) {
    const data = {
      operativeDueDate: dayOffset(seed.offset),
      calculatedDueDate: dayOffset(seed.offset),
      periodProvisional: seed.data.periodProvisional ?? false,
      filingStatusUnconfirmed: seed.data.filingStatusUnconfirmed ?? false,
      filingResponsibility: seed.data.filingResponsibility ?? null,
    };
    if (index === 0) {
      await db.deadlineOccurrence.update({ where: { id: first.id }, data });
    } else {
      await db.deadlineOccurrence.create({
        data: {
          ...data, workspaceId, companyId, clientServiceId: serviceId, cycleId: first.cycleId, ruleVersionId: first.ruleVersionId,
          milestoneKey: "next-action-" + index, deadlineType: first.deadlineType,
        },
      });
    }
  }
  const seeded = await db.deadlineOccurrence.findMany({ where: { workspaceId }, orderBy: { operativeDueDate: "asc" } });
  deadlineIds = seeded.map((row) => row.id);
  await db.scoreConnection.create({ data: { workspaceId, baseUrl: "https://score.example.test", status: "CONNECTED" } });
  await db.scoreTrigger.create({
    data: { workspaceId, kind: "OVERDUE_DEADLINES", triggerUrl: "http://127.0.0.1:8740/hooks/x", secretEncrypted: "x", enabled: true },
  });
});

// Home shows the three oldest, so the clean fourth is read while the oldest is set aside.
async function allFour() {
  const clock = makeHomeClock(new Date());
  const oldest = await loadOverdueDeadlineItems(ctx, clock);
  await db.deadlineOccurrence.update({ where: { id: deadlineIds[0] }, data: { status: "WAIVED" } });
  const rest = await loadOverdueDeadlineItems(ctx, clock);
  await db.deadlineOccurrence.update({ where: { id: deadlineIds[0] }, data: { status: "OPEN" } });
  return { count: oldest.count, items: [...oldest.items, rest.items[2]] };
}

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

describe("overdue deadlines say the next step, not 'file it'", () => {
  it("lists each past-due deadline with its own kind, all linking to the deadline", async () => {
    const section = await allFour();
    expect(section.count).toBe(4);
    expect(section.items.map((item) => (item as unknown as { nextAction: { kind: string } }).nextAction.kind)).toEqual([
      "check_period", "record_status", "monitor_external", "file",
    ]);
    for (const [index, item] of section.items.entries()) {
      expect(item.href).toBe("/deadlines?view=table&overdue=1&deadline=" + deadlineIds[index]);
    }
    expect(plainBoxHint(section.items[0])).not.toMatch(/^File it/);
  });

  it("offers Score only for the deadline that is plainly ours to file", async () => {
    const section = await allFour();
    const states: string[] = [];
    for (const item of section.items) {
      states.push((await loadStartHereScore(ctx, item, true, undefined, new Date())).state);
    }
    expect(states).toEqual(["manual", "manual", "manual", "offer"]);
  });

  it("proposes marking filed with the flag in the title, so the approver sees why", async () => {
    const agentCtx: Ctx = { ...ctx, actor: "agent", channel: "mcp", actorName: "Score" };
    const proposalIds: string[] = [];
    for (const id of deadlineIds) {
      const result = (await markDeadlineFiledProposalTool.run(agentCtx, { deadlineId: id, proofNote: "Receipt" })) as { proposalId: string };
      proposalIds.push(result.proposalId);
    }
    const titles: string[] = [];
    for (const id of proposalIds) {
      titles.push((await db.proposal.findUniqueOrThrow({ where: { id } })).title ?? "");
    }
    expect(titles[0]).toContain("financial period not confirmed");
    expect(titles[1]).toContain("filing status unknown");
    expect(titles[3].startsWith("Mark deadline filed: ")).toBe(true);
  });

  it("names each step in the service's warning, and still counts the four", async () => {
    const signals = await loadRosterSignals(ctx, [{ id: serviceId, companyId, serviceName: "Secretarial", status: "ACTIVE", billingDisposition: "NOT_REQUIRED" }], new Set());
    const lines = signals.warningsByService.get(serviceId) ?? [];
    const line = lines.find((text) => text.startsWith("4 overdue deadlines"));
    expect(line).toBeDefined();
    expect(line).toBe("4 overdue deadlines (1 to check the financial period, 1 to confirm filed, 1 to record or waive)");
    expect(await countOverdueDeadlines(ctx)).toBe(4);
  });
});
