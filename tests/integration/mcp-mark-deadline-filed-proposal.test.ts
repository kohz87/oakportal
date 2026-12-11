import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { acceptAllFields } from "./helpers/accept-all-fields";
import { applyProposal } from "@/server/intake/apply-proposal";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { createCompany } from "@/server/companies/create-company";
import { markDeadlineFiledProposalTool } from "@/server/mcp/tools/mark-deadline-filed-proposal";
import { makeServiceCatalog } from "./helpers/make-service-catalog";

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

// Write services return a Proposal for agent callers; these fixtures always run as a person.
function written<T>(p: Promise<T>): Promise<Exclude<T, { changes: unknown } | { kind: "proposed" }>> {
  return p as Promise<Exclude<T, { changes: unknown } | { kind: "proposed" }>>;
}

// One role with the given grants; a creator (whose role the agent acts with) and a separate approver.
async function setUp(label: string, grants: [string, PermissionAction][]) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const creator = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(creator.id, ws.id, role.id);
  const approverUser = await makeUser({ name: "Daniel Ong" });
  await makeMembership(approverUser.id, ws.id, role.id);
  const approver = personCtx(approverUser.id, ws.id, role.id);
  const agent: Ctx = { ...personCtx(creator.id, ws.id, role.id), actor: "agent", channel: "mcp", actorName: "Score" };
  return { workspaceId: ws.id, approver, approverId: approverUser.id, agent };
}

const GRANTS: [string, PermissionAction][] = [["companies", "CREATE"], ["companies", "READ"], ["services", "CREATE"], ["services", "READ"], ["deadlines", "CREATE"], ["deadlines", "READ"], ["deadlines", "UPDATE"], ["intake", "READ"], ["intake", "APPROVE"]];

let s: Awaited<ReturnType<typeof setUp>>;

// A company with one annual service; returns its first generated deadline.
let uenSeq = 10000;

async function openDeadline() {
  const company = await written(createCompany(s.approver, { uen: "2026" + String(uenSeq++).padStart(5, "0") + "H", name: "Harbourline Logistics " + uniqueSuffix() }));
  const catalog = await makeServiceCatalog(s.workspaceId);
  const { service } = await written(
    assignServiceVariant(s.approver, { companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } }),
  );
  await written(generateServiceCycles(s.approver, { clientServiceId: service.id }));
  return db.deadlineOccurrence.findFirstOrThrow({ where: { workspaceId: s.workspaceId, clientServiceId: service.id }, orderBy: { operativeDueDate: "asc" } });
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  s = await setUp("mcp-deadline-filed", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, s.workspaceId);
});

describe("mark deadline filed proposal", () => {
  it("closes the deadline with the proof note once accepted, as the approving person", async () => {
    const deadline = await openDeadline();
    const { proposalId } = (await markDeadlineFiledProposalTool.run(s.agent, { deadlineId: deadline.id, proofNote: "BizFile receipt 123" })) as { proposalId: string };
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: deadline.id } })).status).toBe("OPEN");
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    const row = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: deadline.id } });
    expect(row.status).toBe("COMPLETED");
    expect(row.closedProofNote).toBe("BizFile receipt 123");
    expect(row.completedById).toBe(s.approverId);
  });

  it("records a deadline the client files as filed by the client once approved", async () => {
    const deadline = await openDeadline();
    await db.deadlineOccurrence.update({ where: { id: deadline.id }, data: { filingResponsibility: "CLIENT" } });
    const { proposalId } = (await markDeadlineFiledProposalTool.run(s.agent, { deadlineId: deadline.id, proofNote: "BizFile receipt 123" })) as { proposalId: string };
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    const row = await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: deadline.id } });
    expect(row.closedProofNote).toBe("Filed by the client. BizFile receipt 123");
  });

  it("changes nothing when the proposal is rejected", async () => {
    const deadline = await openDeadline();
    const { proposalId } = (await markDeadlineFiledProposalTool.run(s.agent, { deadlineId: deadline.id, proofNote: "Receipt" })) as { proposalId: string };
    await db.proposalField.updateMany({ where: { proposalId }, data: { decision: "REJECTED" } });
    expect((await applyProposal(s.approver, { proposalId })).outcome).toBe("REJECTED");
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: deadline.id } })).status).toBe("OPEN");
  });

  it("refuses when the due day moved since the proposal, and stays pending", async () => {
    const deadline = await openDeadline();
    const { proposalId } = (await markDeadlineFiledProposalTool.run(s.agent, { deadlineId: deadline.id, proofNote: "Receipt" })) as { proposalId: string };
    await db.deadlineOccurrence.update({ where: { id: deadline.id }, data: { operativeDueDate: new Date("2027-03-31T00:00:00.000Z") } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow();
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: deadline.id } })).status).toBe("OPEN");
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
  });

  it("shows the due day in the title and the status label, so the approver sees which occurrence closes", async () => {
    const deadline = await openDeadline();
    const { proposalId } = (await markDeadlineFiledProposalTool.run(s.agent, { deadlineId: deadline.id, proofNote: "Receipt" })) as { proposalId: string };
    const dueDay = deadline.operativeDueDate.toISOString().slice(0, 10);
    const proposal = await db.proposal.findUniqueOrThrow({ where: { id: proposalId }, include: { fields: true } });
    expect(proposal.title).toContain("due " + dueDay);
    expect(proposal.fields.find((f) => f.fieldKey === "deadline.status")?.label).toContain(dueDay);
  });

  it("refuses a status other than COMPLETED, and the close is guarded on the due day", async () => {
    const deadline = await openDeadline();
    const { proposalId } = (await markDeadlineFiledProposalTool.run(s.agent, { deadlineId: deadline.id, proofNote: "Receipt" })) as { proposalId: string };
    await db.proposalField.updateMany({ where: { proposalId, fieldKey: "deadline.status" }, data: { incomingValue: "WAIVED" } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow(/completed status/);
    expect((await db.deadlineOccurrence.findUniqueOrThrow({ where: { id: deadline.id } })).status).toBe("OPEN");
  });
});
