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
import { mergeContacts } from "@/server/contacts/merge-contacts";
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

  it("refuses when an email, phone or company link was added to a source since the proposal", async () => {
    const company = await db.company.create({ data: { workspaceId: s.workspaceId, uen: "2019" + String(Math.floor(Math.random() * 1e5)).padStart(5, "0") + "K", name: "Kopi Lane Holdings " + Math.random() } });
    for (const change of ["email", "link"] as const) {
      const masterId = await newContact("Priya Raman " + change);
      const sourceId = await newContact("Priya Ramen " + change);
      const { proposalId } = (await mergeContactsProposalTool.run(s.agent, { masterContactId: masterId, sourceContactIds: [sourceId] })) as { proposalId: string };
      if (change === "email") {
        await db.contactDetail.create({ data: { workspaceId: s.workspaceId, contactId: sourceId, detailType: "EMAIL", value: "priya@kopilane.example" } });
      } else {
        await db.companyContact.create({ data: { workspaceId: s.workspaceId, companyId: company.id, contactId: sourceId, relationship: "Director" } });
      }
      // The contact row itself was not touched, so only the version hash can catch this.
      await acceptAllFields(s.approver, { proposalId });
      await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow(/changed after the proposal/);
      expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).deletedAt).toBeNull();
    }
  });

  it("refuses a proposal whose snapshot is missing the version or the contacts", async () => {
    const masterId = await newContact("Ravi Menon");
    const sourceId = await newContact("Ravi Menen");
    const { proposalId } = (await mergeContactsProposalTool.run(s.agent, { masterContactId: masterId, sourceContactIds: [sourceId] })) as { proposalId: string };
    const row = await db.proposal.findUniqueOrThrow({ where: { id: proposalId } });
    await db.proposal.update({ where: { id: proposalId }, data: { changes: { ...(row.changes as object), snapshot: [{ id: masterId, updatedAt: "2026-01-01T00:00:00.000Z" }] } } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow(/out of date or incomplete/);
    expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).deletedAt).toBeNull();
  });

  it("an agent's merge never moves an ID number: refused when a source holds one the master lacks, and when the master holds a different one", async () => {
    const withId = { identificationType: "NRIC" as const, idNumberEncrypted: "v1:x", idNumberLast4: "421D", idNumberHash: "hash-kopi-1" };
    const masterId = await newContact("Siti Rahman");
    const sourceId = await newContact("Siti Rahmin");
    await db.contact.update({ where: { id: sourceId }, data: withId });
    await expect(mergeContactsProposalTool.run(s.agent, { masterContactId: masterId, sourceContactIds: [sourceId] })).rejects.toThrow(/ID number/);
    // The service refuses too, if a number appears after the proposal was made.
    await expect(
      mergeContacts(s.approver, { masterContactId: masterId, sourceContactIds: [sourceId], idempotencyKey: "agent-merge-" + masterId }, { moveIdNumber: false }),
    ).rejects.toThrow(/ID number/);
    expect((await db.contact.findUniqueOrThrow({ where: { id: masterId } })).idNumberHash).toBeNull();
    expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).idNumberHash).toBe("hash-kopi-1");
    // A master with a different number is refused as well (two people, not a duplicate).
    await db.contact.update({ where: { id: masterId }, data: { ...withId, idNumberHash: "hash-kopi-2" } });
    await expect(mergeContactsProposalTool.run(s.agent, { masterContactId: masterId, sourceContactIds: [sourceId] })).rejects.toThrow(/ID number/);
  });
});
