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
import { mergeContactsProposalTool } from "@/server/mcp/tools/merge-contacts-proposal";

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

const GRANTS: [string, PermissionAction][] = [["contacts", "READ"], ["contacts", "DELETE"], ["intake", "READ"], ["intake", "APPROVE"]];

let s: Awaited<ReturnType<typeof setUp>>;

async function newContact(fullName: string): Promise<string> {
  return (await db.contact.create({ data: { workspaceId: s.workspaceId, fullName, firstName: fullName.split(" ")[0], lastName: "Tan" } })).id;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  s = await setUp("mcp-merge", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, s.workspaceId);
});

describe("merge contacts proposal", () => {
  it("merges the duplicate into the master once accepted, as the approving person", async () => {
    const masterId = await newContact("Mei Ling Tan");
    const sourceId = await newContact("Mei Lin Tan");
    const { proposalId } = (await mergeContactsProposalTool.run(s.agent, { masterContactId: masterId, sourceContactIds: [sourceId] })) as { proposalId: string };
    expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).deletedAt).toBeNull();
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).deletedAt).not.toBeNull();
    expect((await db.contact.findUniqueOrThrow({ where: { id: masterId } })).deletedAt).toBeNull();
    const audit = await db.auditLog.findFirst({ where: { workspaceId: s.workspaceId, action: "CONTACT_MERGED", resourceId: masterId } });
    expect(audit?.actorId).toBe(s.approverId);
  });

  it("merges nothing when the proposal is rejected", async () => {
    const masterId = await newContact("Arun Nair");
    const sourceId = await newContact("Arun Nayar");
    const { proposalId } = (await mergeContactsProposalTool.run(s.agent, { masterContactId: masterId, sourceContactIds: [sourceId] })) as { proposalId: string };
    await db.proposalField.updateMany({ where: { proposalId }, data: { decision: "REJECTED" } });
    expect((await applyProposal(s.approver, { proposalId })).outcome).toBe("REJECTED");
    expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).deletedAt).toBeNull();
  });

  it("refuses when a contact changed since the proposal, and stays pending", async () => {
    const masterId = await newContact("Lim Hwee Ling");
    const sourceId = await newContact("Lim Hwee Lin");
    const { proposalId } = (await mergeContactsProposalTool.run(s.agent, { masterContactId: masterId, sourceContactIds: [sourceId] })) as { proposalId: string };
    await db.contact.update({ where: { id: sourceId }, data: { fullName: "Lim Hwee Lin (edited)" } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow();
    expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).deletedAt).toBeNull();
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
  });
});
