import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { acceptAllFields } from "@/server/intake/accept-all-fields";
import { applyProposal } from "@/server/intake/apply-proposal";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { companyOfficerProposalTool } from "@/server/mcp/tools/company-officer-proposal";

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

const GRANTS: [string, PermissionAction][] = [["companies", "READ"], ["companies", "UPDATE"], ["intake", "READ"], ["intake", "APPROVE"]];

let s: Awaited<ReturnType<typeof setUp>>;
let companyId: string;

async function newOfficer(name: string): Promise<string> {
  const row = await db.companyOfficer.create({ data: { workspaceId: s.workspaceId, companyId, role: "DIRECTOR", name, isCurrent: true } });
  return row.id;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  s = await setUp("mcp-officer", GRANTS);
  companyId = (await db.company.create({ data: { workspaceId: s.workspaceId, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, s.workspaceId);
});

describe("company officer proposal", () => {
  it("changes the role as the approving person once accepted; the ID number is never read or written", async () => {
    const officerId = await newOfficer("Arun Nair");
    const { proposalId } = (await companyOfficerProposalTool.run(s.agent, { companyId, officerId, role: "MANAGING_DIRECTOR" })) as { proposalId: string };
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officerId } })).role).toBe("DIRECTOR");
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officerId } })).role).toBe("MANAGING_DIRECTOR");
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officerId } })).idNumberEncrypted).toBeNull();
  });

  it("ends the appointment as the approving person, and changes nothing when rejected", async () => {
    const endedId = await newOfficer("Lim Hwee Ling");
    const ok = (await companyOfficerProposalTool.run(s.agent, { companyId, officerId: endedId, cessationDate: "2026-11-01" })) as { proposalId: string };
    await acceptAllFields(s.approver, { proposalId: ok.proposalId });
    await applyProposal(s.approver, { proposalId: ok.proposalId });
    const ended = await db.companyOfficer.findUniqueOrThrow({ where: { id: endedId } });
    expect(ended.isCurrent).toBe(false);
    expect(ended.cessationDate?.toISOString().slice(0, 10)).toBe("2026-11-01");

    const keptId = await newOfficer("Tan Boon Kiat");
    const no = (await companyOfficerProposalTool.run(s.agent, { companyId, officerId: keptId, role: "CEO" })) as { proposalId: string };
    await db.proposalField.updateMany({ where: { proposalId: no.proposalId }, data: { decision: "REJECTED" } });
    expect((await applyProposal(s.approver, { proposalId: no.proposalId })).outcome).toBe("REJECTED");
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: keptId } })).role).toBe("DIRECTOR");
  });

  it("refuses when the officer's role changed since the proposal, and stays pending", async () => {
    const officerId = await newOfficer("Sarah Wong");
    const { proposalId } = (await companyOfficerProposalTool.run(s.agent, { companyId, officerId, role: "SECRETARY" })) as { proposalId: string };
    await db.companyOfficer.update({ where: { id: officerId }, data: { role: "ALTERNATE_DIRECTOR" } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow();
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officerId } })).role).toBe("ALTERNATE_DIRECTOR");
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
  });

  it("the tool refuses a cessation before the appointment date", async () => {
    const officerId = await newOfficer("Grace Lee");
    await db.companyOfficer.update({ where: { id: officerId }, data: { appointmentDate: new Date("2026-06-01T00:00:00Z") } });
    await expect(companyOfficerProposalTool.run(s.agent, { companyId, officerId, cessationDate: "2026-05-01" })).rejects.toThrow(/before the appointment/);
  });

  it("applies a role and a cessation together or not at all (no half-applied change)", async () => {
    const officerId = await newOfficer("Jonathan Teo");
    const { proposalId } = (await companyOfficerProposalTool.run(s.agent, { companyId, officerId, role: "CEO", cessationDate: "2026-09-01" })) as { proposalId: string };
    // The appointment now falls after the proposed cessation: the cessation is invalid, so the role must not be written either.
    await db.companyOfficer.update({ where: { id: officerId }, data: { appointmentDate: new Date("2026-10-01T00:00:00Z") } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow();
    const row = await db.companyOfficer.findUniqueOrThrow({ where: { id: officerId } });
    expect(row.role).toBe("DIRECTOR");
    expect(row.cessationDate).toBeNull();
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
    // Fix the appointment and the same proposal applies whole.
    await db.companyOfficer.update({ where: { id: officerId }, data: { appointmentDate: new Date("2026-01-01T00:00:00Z") } });
    await applyProposal(s.approver, { proposalId });
    const done = await db.companyOfficer.findUniqueOrThrow({ where: { id: officerId } });
    expect([done.role, done.isCurrent]).toEqual(["CEO", false]);
  });
});
