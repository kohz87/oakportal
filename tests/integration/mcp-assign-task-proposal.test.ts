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
import { uniqueSuffix } from "./helpers/unique-suffix";
import { createTask } from "@/server/tasks/create-task";
import { assignTaskProposalTool } from "@/server/mcp/tools/assign-task-proposal";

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

const GRANTS: [string, PermissionAction][] = [["tasks", "READ"], ["tasks", "CREATE"], ["tasks", "UPDATE"], ["companies", "READ"], ["intake", "READ"], ["intake", "APPROVE"]];

let s: Awaited<ReturnType<typeof setUp>>;
let companyId: string;
let arunId: string;

async function newTask(title: string): Promise<string> {
  await createTask(s.approver, { title, companyId });
  return (await db.task.findFirstOrThrow({ where: { workspaceId: s.workspaceId, title } })).id;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  s = await setUp("mcp-assign-task", GRANTS);
  companyId = (await db.company.create({ data: { workspaceId: s.workspaceId, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } })).id;
  const arun = await makeUser({ name: "Arun Nair" });
  await makeMembership(arun.id, s.workspaceId, (await db.membership.findFirstOrThrow({ where: { userId: s.approverId } })).roleId);
  arunId = arun.id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, s.workspaceId);
});

describe("assign task proposal", () => {
  it("sets the owner as the approving person once accepted", async () => {
    const taskId = await newTask("Collect the bank statements " + uniqueSuffix());
    const { proposalId } = (await assignTaskProposalTool.run(s.agent, { taskId, ownerId: arunId })) as { proposalId: string };
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).ownerId).toBeNull();
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).ownerId).toBe(arunId);
    const audit = await db.auditLog.findFirst({ where: { workspaceId: s.workspaceId, action: "TASK_UPDATED", resourceId: taskId } });
    expect(audit?.actorId).toBe(s.approverId);
  });

  it("changes nothing when the proposal is rejected", async () => {
    const taskId = await newTask("Prepare the board pack " + uniqueSuffix());
    const { proposalId } = (await assignTaskProposalTool.run(s.agent, { taskId, ownerId: arunId })) as { proposalId: string };
    await db.proposalField.updateMany({ where: { proposalId }, data: { decision: "REJECTED" } });
    expect((await applyProposal(s.approver, { proposalId })).outcome).toBe("REJECTED");
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).ownerId).toBeNull();
  });

  it("refuses when the owner changed since the proposal, and stays pending", async () => {
    const taskId = await newTask("Confirm the registered address " + uniqueSuffix());
    const { proposalId } = (await assignTaskProposalTool.run(s.agent, { taskId, ownerId: arunId })) as { proposalId: string };
    await db.task.update({ where: { id: taskId }, data: { ownerId: s.approverId } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow();
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).ownerId).toBe(s.approverId);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
  });
});
