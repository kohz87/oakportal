import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { mergeContactsProposalTool } from "@/server/mcp/tools/merge-contacts-proposal";
import { changeTaskStatus } from "@/server/tasks/change-task-status";
import { createTask } from "@/server/tasks/create-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const BASE: [string, PermissionAction][] = [
  ["contacts", "READ"], ["tasks", "READ"], ["tasks", "CREATE"], ["tasks", "UPDATE"], ["intake", "READ"], ["intake", "APPROVE"],
];

let workspaceId: string;
let approver: Ctx;
let noDelete: Ctx;
let agent: Ctx;

async function memberOf(wsId: string, grants: [string, PermissionAction][], name: string): Promise<Ctx> {
  const role = await makeRole(wsId, grants);
  const user = await makeUser({ name });
  await makeMembership(user.id, wsId, role.id);
  return personCtx(user.id, wsId, role.id);
}

const contact = async (fullName: string) => (await db.contact.create({ data: { workspaceId, fullName } })).id;
const fieldsOf = (proposalId: string) => db.proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const ws = await makeWorkspace("intake-accept-apply");
  workspaceId = ws.id;
  approver = await memberOf(ws.id, [...BASE, ["contacts", "DELETE"]], "Daniel Ong");
  noDelete = await memberOf(ws.id, BASE, "Mei Ling Tan");
  agent = { ...approver, actor: "agent", channel: "mcp", actorName: "Score" };
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("accept and apply in one step", () => {
  it("shows contact names for a merge and refuses to accept an agent change in bulk", async () => {
    const masterId = await contact("Mei Ling Tan");
    const sourceId = await contact("Mei Lin Tan (old)");
    const { proposalId } = (await mergeContactsProposalTool.run(agent, { masterContactId: masterId, sourceContactIds: [sourceId] })) as { proposalId: string };
    const item = await getIntakeItem(approver, { proposalId });
    expect(JSON.stringify(item?.fields[0]?.incomingValue)).toContain("Mei Lin Tan (old)");
    const ids = (await fieldsOf(proposalId)).map((field) => field.id);
    await expect(acceptAndApplyProposal(approver, { proposalId, fieldIds: ids })).rejects.toBeInstanceOf(ValidationError);
    expect((await fieldsOf(proposalId)).map((field) => field.decision)).toEqual(["PENDING"]);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
    expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).deletedAt).toBeNull();
  });

  it("needs contacts:delete to accept a merge, then applies it once the person accepted it", async () => {
    const masterId = await contact("Arun Nair");
    const sourceId = await contact("Arun Nayar");
    const { proposalId } = (await mergeContactsProposalTool.run(agent, { masterContactId: masterId, sourceContactIds: [sourceId] })) as { proposalId: string };
    const [field] = await fieldsOf(proposalId);
    await expect(decideProposalField(noDelete, { fieldId: field!.id, decision: "ACCEPTED" })).rejects.toBeInstanceOf(PermissionError);
    expect((await fieldsOf(proposalId))[0]?.decision).toBe("PENDING");
    await decideProposalField(approver, { fieldId: field!.id, decision: "ACCEPTED" });
    const result = await acceptAndApplyProposal(approver, { proposalId, fieldIds: [field!.id] });
    expect(result.outcome).toBe("APPLIED");
    expect((await db.contact.findUniqueOrThrow({ where: { id: sourceId } })).deletedAt).not.toBeNull();
  });

  it("leaves nothing accepted when the item cannot be applied", async () => {
    const proposal = await db.proposal.create({
      data: { workspaceId, source: "FORM", sourceName: "Harbourline Logistics form", resource: "companies", title: "Profile update", changes: {} },
    });
    await db.proposalField.createMany({
      data: [
        { workspaceId, proposalId: proposal.id, fieldKey: "company.name", label: "Name", incomingValue: "Harbourline Logistics Pte. Ltd." },
        { workspaceId, proposalId: proposal.id, fieldKey: "company.displayAlias", label: "Alias", incomingValue: "HL" },
      ],
    });
    const ids = (await fieldsOf(proposal.id)).map((field) => field.id);
    // Not linked to a company, so applying is refused after the accepts were written; they roll back with it.
    await expect(acceptAndApplyProposal(approver, { proposalId: proposal.id, fieldIds: ids })).rejects.toBeInstanceOf(ValidationError);
    expect((await fieldsOf(proposal.id)).map((field) => field.decision)).toEqual(["PENDING", "PENDING"]);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposal.id } })).status).toBe("PENDING");
    // A list that misses a change the page showed is refused too.
    await expect(acceptAndApplyProposal(approver, { proposalId: proposal.id, fieldIds: [ids[0]!] })).rejects.toBeInstanceOf(ValidationError);
  });

  it("undoes the claim and the accepts when no applier could change anything, and never settles", async () => {
    const company = await db.company.create({ data: { workspaceId, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
    const proposal = await db.proposal.create({
      data: { workspaceId, source: "FORM", sourceName: "Kopi Lane form", resource: "companies", title: "Profile update", companyId: company.id, changes: {} },
    });
    await db.proposalField.createMany({
      data: [
        { workspaceId, proposalId: proposal.id, fieldKey: "company.name", label: "Name", incomingValue: "Kopi Lane Holdings Limited" },
        { workspaceId, proposalId: proposal.id, fieldKey: "company.displayAlias", label: "Alias", incomingValue: "KLH" },
      ],
    });
    const [first, second] = await fieldsOf(proposal.id);
    await decideProposalField(approver, { fieldId: first!.id, decision: "ACCEPTED" });
    // The approver has no companies:update, so the applier refuses and nothing is written.
    await expect(acceptAndApplyProposal(approver, { proposalId: proposal.id, fieldIds: [first!.id, second!.id] })).rejects.toThrow();
    expect((await fieldsOf(proposal.id)).map((field) => field.decision)).toEqual(["ACCEPTED", "PENDING"]);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposal.id } })).status).toBe("PENDING");
    expect(await db.auditLog.count({ where: { workspaceId, proposalId: proposal.id, action: "INTAKE_ACCEPT_UNDONE" } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId, proposalId: proposal.id, action: "INTAKE_APPLIED" } })).toBe(0);
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).name).toBe("Kopi Lane Holdings Pte. Ltd.");
  });

  it("shows the failure reason as its own change and applies the accepted one", async () => {
    await createTask(approver, { title: "Lodge the charge", companyId: undefined });
    const task = await db.task.findFirstOrThrow({ where: { workspaceId, title: "Lodge the charge" } });
    // An agent through changeTaskStatus gets the same proposal the MCP tool builds, which the applier can approve.
    const { proposalId } = (await changeTaskStatus(agent, task.id, "fail", "Portal was down")) as { proposalId: string };
    const fields = await fieldsOf(proposalId);
    expect(fields.map((field) => field.fieldKey)).toEqual(["task.status", "task.failureReason"]);
    expect(fields[1]?.incomingValue).toBe("Portal was down");
    const ids = fields.map((field) => field.id);
    await expect(acceptAndApplyProposal(approver, { proposalId, fieldIds: ids })).rejects.toBeInstanceOf(ValidationError);
    await decideProposalField(approver, { fieldId: fields[0]!.id, decision: "ACCEPTED" });
    await decideProposalField(approver, { fieldId: fields[1]!.id, decision: "REJECTED" });
    // The status was accepted but its reason was not: nothing is applied and the item stays open.
    await expect(acceptAndApplyProposal(approver, { proposalId, fieldIds: ids })).rejects.toThrow(/failure reason/);
    expect((await db.task.findUniqueOrThrow({ where: { id: task.id } })).status).not.toBe("FAILED");
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
  });

  it("applies a failed status with the reason the person accepted", async () => {
    await createTask(approver, { title: "File the annual return", companyId: undefined });
    const task = await db.task.findFirstOrThrow({ where: { workspaceId, title: "File the annual return" } });
    const { proposalId } = (await changeTaskStatus(agent, task.id, "fail", "ACRA rejected the filing")) as { proposalId: string };
    const ids = (await fieldsOf(proposalId)).map((field) => field.id);
    for (const fieldId of ids) await decideProposalField(approver, { fieldId, decision: "ACCEPTED" });
    expect((await acceptAndApplyProposal(approver, { proposalId, fieldIds: ids })).outcome).toBe("APPLIED");
    expect(await db.task.findUniqueOrThrow({ where: { id: task.id } })).toMatchObject({ status: "FAILED", failureReason: "ACRA rejected the filing" });
  });
});
