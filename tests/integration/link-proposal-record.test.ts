import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { linkProposalRecord } from "@/server/intake/link-proposal-record";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

type VaultUser = Awaited<ReturnType<typeof makeVaultUser>>;

let user: VaultUser;
let contactId: string;

beforeAll(async () => {
  user = await makeVaultUser("link-record", [
    ["intake", "APPROVE"],
    ["intake", "READ"],
  ]);
  const contact = await db.contact.create({
    data: { workspaceId: user.workspaceId, fullName: "Mei Ling Tan", nationality: "Singaporean" },
  });
  contactId = contact.id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

// A pending form item with one field per key. Nothing is on file for any of them until it is linked.
async function makePendingProposal(fieldKeys: string[]): Promise<string> {
  const proposal = await db.proposal.create({
    data: {
      workspaceId: user.workspaceId,
      source: "FORM",
      sourceName: "Client intake form",
      resource: "forms",
      changes: {},
      sourceKind: "FORM",
      title: "Response from Mei Ling Tan",
    },
  });
  for (const fieldKey of fieldKeys) {
    await db.proposalField.create({
      data: {
        workspaceId: user.workspaceId,
        proposalId: proposal.id,
        fieldKey,
        label: fieldKey,
        incomingValue: { value: "incoming" },
      },
    });
  }
  return proposal.id;
}

async function currentValueOf(proposalId: string, fieldKey: string): Promise<unknown> {
  const field = await db.proposalField.findFirst({ where: { proposalId, fieldKey } });
  return field?.currentValue ?? null;
}

describe("linkProposalRecord", () => {
  it("links a contact and recomputes the mapped current values from the record", async () => {
    const proposalId = await makePendingProposal(["contact.fullName", "contact.nationality", "company.name"]);
    await linkProposalRecord(user.ctx, { proposalId, contactId });
    const row = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(row.contactId).toBe(contactId);
    expect(row.companyId).toBeNull();
    expect(await currentValueOf(proposalId, "contact.fullName")).toBe("Mei Ling Tan");
    expect(await currentValueOf(proposalId, "contact.nationality")).toBe("Singaporean");
    expect(await currentValueOf(proposalId, "company.name")).toBeNull();
  });

  it("links a company, keeps the contact link when only the company is given, and clears a link with null", async () => {
    const proposalId = await makePendingProposal(["company.name"]);
    await linkProposalRecord(user.ctx, { proposalId, contactId });
    await linkProposalRecord(user.ctx, { proposalId, companyId: user.company.id });
    let row = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(row.companyId).toBe(user.company.id);
    expect(row.contactId).toBe(contactId);
    expect(await currentValueOf(proposalId, "company.name")).toBe("Kopi Lane Holdings Pte. Ltd.");

    await linkProposalRecord(user.ctx, { proposalId, companyId: null });
    row = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(row.companyId).toBeNull();
    expect(row.contactId).toBe(contactId);
    expect(await currentValueOf(proposalId, "company.name")).toBeNull();
  });

  it("leaves the current value of a field that is not a mapping target unchanged", async () => {
    const proposalId = await makePendingProposal(["company.registeredAddress"]);
    await db.proposalField.updateMany({
      where: { proposalId },
      data: { currentValue: { block: "12" } },
    });
    await linkProposalRecord(user.ctx, { proposalId, companyId: user.company.id });
    expect(await currentValueOf(proposalId, "company.registeredAddress")).toEqual({ block: "12" });
  });

  it("refuses a person without intake approve, and changes nothing", async () => {
    const proposalId = await makePendingProposal(["contact.fullName"]);
    const role = await makeRole(user.workspaceId, [["intake", "READ"]]);
    const readOnly = personCtx(user.userId, user.workspaceId, role.id);
    await expect(linkProposalRecord(readOnly, { proposalId, contactId })).rejects.toThrow(PermissionError);
    const row = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(row.contactId).toBeNull();
  });

  it("refuses an item that is no longer pending", async () => {
    const proposalId = await makePendingProposal(["contact.fullName"]);
    await db.proposal.update({ where: { id: proposalId }, data: { status: "REJECTED" } });
    await expect(linkProposalRecord(user.ctx, { proposalId, contactId })).rejects.toThrow(ConflictError);
    const row = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(row.contactId).toBeNull();
  });

  it("refuses a company or contact that is not in this workspace", async () => {
    const proposalId = await makePendingProposal(["contact.fullName"]);
    await expect(linkProposalRecord(user.ctx, { proposalId, companyId: "does-not-exist" })).rejects.toThrow(NotFoundError);
    await expect(linkProposalRecord(user.ctx, { proposalId, contactId: "does-not-exist" })).rejects.toThrow(NotFoundError);
  });

  it("writes an audit entry for the link in the same transaction", async () => {
    const proposalId = await makePendingProposal(["contact.fullName"]);
    await linkProposalRecord(user.ctx, { proposalId, contactId });
    const entry = await db.auditLog.findFirst({
      where: { workspaceId: user.workspaceId, action: "INTAKE_LINKED", resourceId: proposalId },
    });
    expect(entry).not.toBeNull();
    expect(entry?.summary).toContain("Mei Ling Tan");
  });
});
