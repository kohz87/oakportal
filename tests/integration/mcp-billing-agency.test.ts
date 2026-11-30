import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { ConflictError } from "@/lib/errors";
import { deferOccurrence } from "@/server/billing/mutate/defer-occurrence";
import { enterOccurrenceQuantity } from "@/server/billing/mutate/enter-occurrence-quantity";
import { reopenOccurrence } from "@/server/billing/mutate/reopen-occurrence";
import { waiveOccurrence } from "@/server/billing/mutate/waive-occurrence";
import { applyProposal } from "@/server/intake/apply-proposal";
import { runAct } from "@/server/mcp/act/run-act";
import { deferOccurrenceProposalTool } from "@/server/mcp/tools/defer-occurrence-proposal";
import { enterQuantityProposalTool } from "@/server/mcp/tools/enter-quantity-proposal";
import { markOccurrencesBilledTool } from "@/server/mcp/tools/mark-occurrences-billed";
import { reopenOccurrenceProposalTool } from "@/server/mcp/tools/reopen-occurrence-proposal";
import { waiveOccurrenceProposalTool } from "@/server/mcp/tools/waive-occurrence-proposal";
import { acceptAllFields } from "./helpers/accept-all-fields";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

// Made-up data only. Billing occurrences are rows written straight to the test DB, as the postpaid billing tests do.
const GRANTS: [string, PermissionAction][] = [["billing", "UPDATE"], ["intake", "READ"], ["intake", "APPROVE"]];
const TIERED = { mode: "VOLUME", unitLabel: "pages", tiers: [{ upTo: null, flatAmount: "0", unitAmount: "2.00" }] };

let workspaceId = "";
let creatorId = "";
let roleId = "";
let approver: Ctx;
let agent: Ctx;
let variantId = "";

// The agent ctx a proposal or act call runs with: the creator's role, with the agent channel the MCP server uses.
const agentCtx = (extra: Partial<Ctx> = {}): Ctx => ({ ...personCtx(creatorId, workspaceId, roleId), actor: "agent", channel: "mcp", actorName: "Desk helper (agent)", ...extra });

beforeAll(async () => {
  workspaceId = (await createTestWorkspace(db, "billing-agency")).workspaceId;
  const creator = await makeUser({ name: "Mei Ling Tan" });
  creatorId = creator.id;
  const role = await makeRole(workspaceId, GRANTS);
  roleId = role.id;
  await makeMembership(creator.id, workspaceId, role.id);
  const approverUser = await makeUser({ name: "Daniel Ong" });
  await makeMembership(approverUser.id, workspaceId, role.id);
  approver = personCtx(approverUser.id, workspaceId, role.id);
  agent = agentCtx();
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Tax" } });
  variantId = (await db.serviceVariant.create({ data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual", serviceCadence: "ANNUALLY" } })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// One company, service, fee line and occurrence. Tiered rows get a postpaid line with a tier table so a quantity can be priced.
async function makeOccurrence(status: "OPEN" | "BILLED" | "WAIVED" = "OPEN", tiered = false) {
  const suffix = uniqueSuffix();
  const company = await db.company.create({ data: { workspaceId, uen: "T" + suffix.slice(0, 8).toUpperCase() + "K", name: "Kopi Lane Holdings " + suffix } });
  const service = await db.clientService.create({
    data: { workspaceId, companyId: company.id, serviceVariantId: variantId, familyName: "Tax", serviceName: "Tax filing", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2028-01-01"), status: "ACTIVE", billingDisposition: "CONFIGURED" },
  });
  const line = await db.clientServiceFeeLine.create({
    data: {
      workspaceId, clientServiceId: service.id, description: "Filing fee", billingFrequency: "ANNUALLY", displayOrder: 0, amountCents: BigInt(150000),
      billingTiming: tiered ? "POSTPAID" : "PREPAID", postpaidTrigger: tiered ? "SG_ECI_FILED" : null, tieredPricing: tiered ? TIERED : undefined,
    } as never,
  });
  const occ = await db.billingOccurrence.create({
    data: {
      workspaceId, companyId: company.id, clientServiceId: service.id, feeLineId: line.id, billingPeriodKey: "YA2029", scheduleEntryKey: "test-" + suffix,
      generationKey: "agency-" + suffix, calculatedExpectedDate: dayKeyToDbDate("2029-06-01"), operativeExpectedDate: dayKeyToDbDate("2029-06-01"),
      baseAmountCents: BigInt(150000), baseCurrency: "SGD", operativeAmountCents: BigInt(150000), operativeCurrency: "SGD", status,
      billedDate: status === "BILLED" ? dayKeyToDbDate("2029-06-02") : null,
    } as never,
  });
  return occ;
}

// Applies through the real applyProposal, as the intake inbox does, so a refusal also shows the item staying pending.
async function applyDirectly(ctx: Ctx, proposalId: string): Promise<void> {
  await applyProposal(ctx, { proposalId });
}

const statusOf = async (id: string) => (await db.proposal.findUniqueOrThrow({ where: { id } })).status;

const row = (id: string) => db.billingOccurrence.findUniqueOrThrow({ where: { id } });

describe("act: mark occurrences billed", () => {
  it("marks open rows billed at once and audits the change as the agent", async () => {
    const occ = await makeOccurrence();
    const result = await runAct(agent, markOccurrencesBilledTool, { occurrenceIds: [occ.id], invoiceRef: "INV-0001", billedOn: "2026-11-30" }, "token-billing");
    expect(result).toEqual({ billed: 1, skipped: 0 });
    const after = await row(occ.id);
    expect(after.status).toBe("BILLED");
    expect(after.externalReference).toBe("INV-0001");
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "BILLING_OCCURRENCES_BILLED" } });
    expect(audit?.summary).toContain("By agent");
  });

  it("runs once for a repeated idempotency key", async () => {
    const occ = await makeOccurrence();
    const args = { occurrenceIds: [occ.id], billedOn: "2026-11-30", idempotencyKey: "billing-key-0001" };
    const first = await runAct(agent, markOccurrencesBilledTool, args, "token-billing");
    const second = await runAct(agent, markOccurrencesBilledTool, args, "token-billing");
    expect(second).toEqual(first);
    expect((await row(occ.id)).status).toBe("BILLED");
  });

  it("skips a row that is not open and reports it", async () => {
    const open = await makeOccurrence();
    const waived = await makeOccurrence("WAIVED");
    const result = await runAct(agent, markOccurrencesBilledTool, { occurrenceIds: [open.id, waived.id], billedOn: "2026-11-30" }, "token-billing");
    expect(result).toEqual({ billed: 1, skipped: 1 });
    expect((await row(waived.id)).status).toBe("WAIVED");
  });
});

describe("person-only billing services", () => {
  it.each([
    ["defer", (id: string) => deferOccurrence(agentCtx({ agentAct: "mark_occurrences_billed" }), { id, date: "2029-07-01", reason: "Client asked" })],
    ["waive", (id: string) => waiveOccurrence(agentCtx({ agentAct: "mark_occurrences_billed" }), { id, reason: "Client asked" })],
    ["reopen", (id: string) => reopenOccurrence(agentCtx({ agentAct: "mark_occurrences_billed" }), { id })],
    ["enter quantity", (id: string) => enterOccurrenceQuantity(agentCtx({ agentAct: "mark_occurrences_billed" }), { id, quantity: "3" })],
  ])("still refuses an agent with the act pass for %s", async (_label, call) => {
    const occ = await makeOccurrence();
    await expect(call(occ.id)).rejects.toThrow("Agents cannot change billing. A person has to do this.");
    expect((await row(occ.id)).status).toBe("OPEN");
  });
});

describe("proposal tools", () => {
  it("enters a quantity once the approver accepts it", async () => {
    const occ = await makeOccurrence("OPEN", true);
    const { proposalId } = (await enterQuantityProposalTool.run(agent, { occurrenceId: occ.id, quantity: "12" })) as { proposalId: string };
    expect((await row(occ.id)).quantity).toBeNull();
    await acceptAllFields(approver, { proposalId });
    await applyDirectly(approver, proposalId);
    expect((await row(occ.id)).quantity?.toString()).toBe("12");
  });

  it("moves the expected date once the approver accepts it", async () => {
    const occ = await makeOccurrence();
    const { proposalId } = (await deferOccurrenceProposalTool.run(agent, { occurrenceId: occ.id, date: "2029-07-01", reason: "Client asked for later" })) as { proposalId: string };
    await acceptAllFields(approver, { proposalId });
    await applyDirectly(approver, proposalId);
    expect((await row(occ.id)).operativeExpectedDate.toISOString().slice(0, 10)).toBe("2029-07-01");
  });

  it("waives an open row once the approver accepts it", async () => {
    const occ = await makeOccurrence();
    const { proposalId } = (await waiveOccurrenceProposalTool.run(agent, { occurrenceId: occ.id, reason: "Client agreed to waive" })) as { proposalId: string };
    await acceptAllFields(approver, { proposalId });
    await applyDirectly(approver, proposalId);
    expect((await row(occ.id)).status).toBe("WAIVED");
  });

  it("reopens a billed row once the approver accepts it", async () => {
    const occ = await makeOccurrence("BILLED");
    const { proposalId } = (await reopenOccurrenceProposalTool.run(agent, { occurrenceId: occ.id })) as { proposalId: string };
    await acceptAllFields(approver, { proposalId });
    await applyDirectly(approver, proposalId);
    expect((await row(occ.id)).status).toBe("OPEN");
  });

  it("refuses a proposal whose status does not allow the change", async () => {
    const billed = await makeOccurrence("BILLED");
    await expect(waiveOccurrenceProposalTool.run(agent, { occurrenceId: billed.id, reason: "Too late" })).rejects.toBeInstanceOf(ConflictError);
    const open = await makeOccurrence();
    await expect(reopenOccurrenceProposalTool.run(agent, { occurrenceId: open.id })).rejects.toBeInstanceOf(ConflictError);
  });

  it("stays pending and changes nothing when the row moved on after the proposal", async () => {
    const occ = await makeOccurrence();
    const { proposalId } = (await waiveOccurrenceProposalTool.run(agent, { occurrenceId: occ.id, reason: "Client agreed to waive" })) as { proposalId: string };
    await db.billingOccurrence.update({ where: { id: occ.id }, data: { status: "BILLED", billedDate: dayKeyToDbDate("2029-06-02") } });
    await acceptAllFields(approver, { proposalId });
    await expect(applyDirectly(approver, proposalId)).rejects.toThrow("This occurrence changed since the proposal.");
    expect((await row(occ.id)).status).toBe("BILLED");
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("refuses an entered quantity when a person entered another one after the proposal", async () => {
    const occ = await makeOccurrence("OPEN", true);
    const { proposalId } = (await enterQuantityProposalTool.run(agent, { occurrenceId: occ.id, quantity: "12" })) as { proposalId: string };
    const field = await db.proposalField.findFirstOrThrow({ where: { proposalId } });
    expect(field.currentValue).toBe("");
    await db.billingOccurrence.update({ where: { id: occ.id }, data: { quantity: "10" } });
    await acceptAllFields(approver, { proposalId });
    await expect(applyDirectly(approver, proposalId)).rejects.toThrow("The quantity changed since the proposal.");
    expect((await row(occ.id)).quantity?.toString()).toBe("10");
    expect(await statusOf(proposalId)).toBe("PENDING");
  });

  it("refuses to apply when the approver lacks billing:update, and the item stays pending", async () => {
    const occ = await makeOccurrence();
    const { proposalId } = (await waiveOccurrenceProposalTool.run(agent, { occurrenceId: occ.id, reason: "Client agreed to waive" })) as { proposalId: string };
    const intakeOnly = await makeRole(workspaceId, [["intake", "READ"], ["intake", "APPROVE"]]);
    const user = await makeUser({ name: "Siew Hoon Lim" });
    await makeMembership(user.id, workspaceId, intakeOnly.id);
    const weakApprover = personCtx(user.id, workspaceId, intakeOnly.id);
    await acceptAllFields(weakApprover, { proposalId });
    await expect(applyDirectly(weakApprover, proposalId)).rejects.toThrow("Approving this needs the billing update permission.");
    expect((await row(occ.id)).status).toBe("OPEN");
    expect(await statusOf(proposalId)).toBe("PENDING");
  });
});
