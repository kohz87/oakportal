import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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
import { createTask } from "@/server/tasks/create-task";
import { ValidationError } from "@/lib/errors";
import { changeTaskStatus } from "@/server/tasks/change-task-status";
import { TASK_CANCEL_REASON_KEY, TASK_STATUS_KEY } from "@/server/intake/appliers/agent-write-field-keys";
import { CANCEL_REASON_NOT_ACCEPTED, NO_CANCEL_REASON } from "@/server/intake/appliers/apply-task-status";
import { taskStatusProposalTool } from "@/server/mcp/tools/task-status-proposal";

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

async function newTask(title: string): Promise<string> {
  await createTask(s.approver, { title, companyId });
  return (await db.task.findFirstOrThrow({ where: { workspaceId: s.workspaceId, title } })).id;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  s = await setUp("mcp-task-status", GRANTS);
  companyId = (await db.company.create({ data: { workspaceId: s.workspaceId, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, s.workspaceId);
});

describe("task status proposal", () => {
  it("applies the status as the approving person once accepted; the task is unchanged before that", async () => {
    const taskId = await newTask("Lodge the annual return " + uniqueSuffix());
    const { proposalId } = (await taskStatusProposalTool.run(s.agent, { taskId, action: "pause" })) as { proposalId: string };
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("NOT_STARTED");
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("PAUSED");
    const audit = await db.auditLog.findFirst({ where: { workspaceId: s.workspaceId, action: "TASK_STATUS_CHANGED", resourceId: taskId } });
    expect(audit?.actorId).toBe(s.approverId);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("APPLIED");
  });

  it("proposes and applies a resume to the status the task had before it was paused", async () => {
    const taskId = await newTask("Review the share register " + uniqueSuffix());
    await db.task.update({ where: { id: taskId }, data: { status: "IN_PROGRESS" } });
    await changeTaskStatus(s.approver, taskId, "pause");
    const { proposalId } = (await taskStatusProposalTool.run(s.agent, { taskId, action: "resume" })) as { proposalId: string };
    const field = await db.proposalField.findFirstOrThrow({ where: { proposalId, fieldKey: TASK_STATUS_KEY } });
    expect(field.incomingValue).toBe("IN_PROGRESS");
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("IN_PROGRESS");
  });

  it("builds the same resume proposal when the agent uses the shared status change", async () => {
    const taskId = await newTask("Check the register of charges " + uniqueSuffix());
    await db.task.update({ where: { id: taskId }, data: { status: "IN_PROGRESS" } });
    await changeTaskStatus(s.approver, taskId, "waitClient");
    const result = await changeTaskStatus(s.agent, taskId, "resume");
    if (!("kind" in result)) throw new Error("expected a proposal");
    const field = await db.proposalField.findFirstOrThrow({ where: { proposalId: result.proposalId, fieldKey: TASK_STATUS_KEY } });
    expect(field.incomingValue).toBe("IN_PROGRESS");
  });

  it("changes nothing when the proposal is rejected", async () => {
    const taskId = await newTask("Renew the director consent " + uniqueSuffix());
    const { proposalId } = (await taskStatusProposalTool.run(s.agent, { taskId, action: "cancel", reason: "Client moved to another firm" })) as { proposalId: string };
    await db.proposalField.updateMany({ where: { proposalId }, data: { decision: "REJECTED" } });
    const result = await applyProposal(s.approver, { proposalId });
    expect(result.outcome).toBe("REJECTED");
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("NOT_STARTED");
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("REJECTED");
  });

  it("refuses when the task is no longer in the status the agent saw, and the proposal stays pending", async () => {
    const taskId = await newTask("File the charge " + uniqueSuffix());
    const { proposalId } = (await taskStatusProposalTool.run(s.agent, { taskId, action: "pause" })) as { proposalId: string };
    await db.task.update({ where: { id: taskId }, data: { status: "IN_PROGRESS" } });
    await acceptAllFields(s.approver, { proposalId });
    await expect(applyProposal(s.approver, { proposalId })).rejects.toThrow();
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("IN_PROGRESS");
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
  });

  it("shows the cancel reason as its own field and writes the accepted reason to the audit history", async () => {
    const taskId = await newTask("Collect the board minutes " + uniqueSuffix());
    const { proposalId } = (await taskStatusProposalTool.run(s.agent, { taskId, action: "cancel", reason: "Client moved to another firm" })) as { proposalId: string };
    const field = await db.proposalField.findFirstOrThrow({ where: { proposalId, fieldKey: TASK_CANCEL_REASON_KEY } });
    expect(field.incomingValue).toBe("Client moved to another firm");
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("CANCELLED");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: s.workspaceId, action: "TASK_STATUS_CHANGED", resourceId: taskId } });
    expect(audit.after).toMatchObject({ status: "CANCELLED", cancellationReason: "Client moved to another firm" });
    expect(audit.summary).toContain("Client moved to another firm");
  });

  it("refuses an agent proposal to cancel without a reason", async () => {
    const taskId = await newTask("Send the engagement letter " + uniqueSuffix());
    await expect(taskStatusProposalTool.run(s.agent, { taskId, action: "cancel" })).rejects.toBeInstanceOf(ValidationError);
    expect(await db.proposal.count({ where: { workspaceId: s.workspaceId, changes: { path: ["taskId"], equals: taskId } } })).toBe(0);
  });

  it("approves a cancel proposal made before reasons were required, with a plain note instead of a reason", async () => {
    const taskId = await newTask("File the old return " + uniqueSuffix());
    const { proposalId } = (await taskStatusProposalTool.run(s.agent, { taskId, action: "cancel", reason: "Temporary" })) as { proposalId: string };
    // Make it look like an older proposal: no reason field, no reason in the changes.
    await db.proposalField.deleteMany({ where: { proposalId, fieldKey: TASK_CANCEL_REASON_KEY } });
    const proposal = await db.proposal.findUniqueOrThrow({ where: { id: proposalId } });
    const oldChanges = { ...(proposal.changes as Record<string, unknown>) };
    delete oldChanges.reason;
    await db.proposal.update({ where: { id: proposalId }, data: { changes: oldChanges as object } });
    await acceptAllFields(s.approver, { proposalId });
    await applyProposal(s.approver, { proposalId });
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("CANCELLED");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: s.workspaceId, action: "TASK_STATUS_CHANGED", resourceId: taskId } });
    expect(audit.after).toMatchObject({ cancellationReason: NO_CANCEL_REASON });
  });

  it("says the reason was not accepted when the approver takes the cancel but rejects the reason", async () => {
    const taskId = await newTask("Close the old file " + uniqueSuffix());
    const { proposalId } = (await taskStatusProposalTool.run(s.agent, { taskId, action: "cancel", reason: "Client moved to another firm" })) as { proposalId: string };
    await acceptAllFields(s.approver, { proposalId });
    await db.proposalField.updateMany({ where: { proposalId, fieldKey: TASK_CANCEL_REASON_KEY }, data: { decision: "REJECTED" } });
    await applyProposal(s.approver, { proposalId });
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("CANCELLED");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: s.workspaceId, action: "TASK_STATUS_CHANGED", resourceId: taskId } });
    expect(audit.after).toMatchObject({ cancellationReason: CANCEL_REASON_NOT_ACCEPTED });
    expect(audit.summary).not.toContain("Client moved to another firm");
  });
});
