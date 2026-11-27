import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { acceptAllFields } from "@/server/intake/accept-all-fields";
import { applyProposal } from "@/server/intake/apply-proposal";
import { taskStatusProposalTool } from "@/server/mcp/tools/task-status-proposal";
import { createTask } from "@/server/tasks/create-task";
import { getTaskCounts } from "@/server/tasks/get-task-counts";
import { listTasks } from "@/server/tasks/list-tasks";
import { markTaskFailed } from "@/server/tasks/mark-task-failed";
import { markTaskWaiting } from "@/server/tasks/mark-task-waiting";
import { pauseTask } from "@/server/tasks/pause-task";
import { resumeTask } from "@/server/tasks/resume-task";
import { retryTask } from "@/server/tasks/retry-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const GRANTS: [string, PermissionAction][] = [
  ["tasks", "READ"], ["tasks", "CREATE"], ["tasks", "UPDATE"], ["companies", "READ"], ["intake", "READ"], ["intake", "APPROVE"],
];

let workspaceId: string;
let person: Ctx;
let agent: Ctx;
let companyId: string;

async function newTask(title: string): Promise<string> {
  await createTask(person, { title, companyId });
  return (await db.task.findFirstOrThrow({ where: { workspaceId, title } })).id;
}

const read = (id: string) => db.task.findUniqueOrThrow({ where: { id } });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const ws = await makeWorkspace("task-wait-fail");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  person = personCtx(user.id, ws.id, role.id);
  agent = { ...person, actor: "agent", channel: "mcp", actorName: "Score" };
  companyId = (await db.company.create({ data: { workspaceId, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("waiting on client", () => {
  it("marks a task waiting (audited), counts it under Waiting on client, and Resume leaves it", async () => {
    const id = await newTask("Collect bank statements " + uniqueSuffix());
    await markTaskWaiting(person, { taskId: id });
    expect((await read(id)).status).toBe("WAITING_ON_CLIENT");
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "TASK_STATUS_CHANGED", resourceId: id } });
    expect(audit?.summary).toContain("WAITING_ON_CLIENT");
    const waiting = await listTasks(person, { quick: "waitingOnClient" });
    expect(waiting.rows.map((row) => row.id)).toContain(id);
    expect((await getTaskCounts(person)).waitingOnClient).toBeGreaterThanOrEqual(1);
    await expect(pauseTask(person, { taskId: id })).rejects.toBeInstanceOf(ValidationError);
    await resumeTask(person, { taskId: id });
    expect((await read(id)).status).toBe("NOT_STARTED");
  });

  it("makes an agent propose it instead of changing the task", async () => {
    const id = await newTask("Collect IDs " + uniqueSuffix());
    const result = await markTaskWaiting(agent, { taskId: id });
    expect(result).toHaveProperty("proposalId");
    expect((await read(id)).status).toBe("NOT_STARTED");
  });
});

describe("failed tasks", () => {
  it("stores the reason and time, shows it, and Retry clears both and returns the task to the status its stages give", async () => {
    const id = await newTask("File the annual return " + uniqueSuffix());
    await expect(markTaskFailed(person, { taskId: id, reason: "  " })).rejects.toBeInstanceOf(ValidationError);
    await markTaskFailed(person, { taskId: id, reason: "ACRA rejected the filing" });
    const failed = await read(id);
    expect(failed).toMatchObject({ status: "FAILED", failureReason: "ACRA rejected the filing" });
    expect(failed.failedAt).not.toBeNull();
    const listed = await listTasks(person, { status: "FAILED" });
    expect(listed.rows.find((row) => row.id === id)?.failureReason).toBe("ACRA rejected the filing");
    await expect(resumeTask(person, { taskId: id })).rejects.toBeInstanceOf(ValidationError);
    await retryTask(person, { taskId: id });
    const retried = await read(id);
    // No stage has started, so Retry gives Not started (it follows the stages, as Resume does).
    expect(retried).toMatchObject({ status: "NOT_STARTED", failureReason: null, failedAt: null });
    await expect(retryTask(person, { taskId: id })).rejects.toBeInstanceOf(ValidationError);
  });

  it("can fail a task that is waiting on the client", async () => {
    const id = await newTask("Chase the client " + uniqueSuffix());
    await markTaskWaiting(person, { taskId: id });
    await markTaskFailed(person, { taskId: id, reason: "Client did not reply" });
    expect((await read(id)).status).toBe("FAILED");
  });

  it("applies an agent's mark-failed proposal with its reason once a person approves", async () => {
    const id = await newTask("Lodge the charge " + uniqueSuffix());
    await expect(taskStatusProposalTool.run(agent, { taskId: id, action: "fail" })).rejects.toBeInstanceOf(ValidationError);
    const { proposalId } = (await taskStatusProposalTool.run(agent, { taskId: id, action: "fail", reason: "Portal was down" })) as { proposalId: string };
    expect((await read(id)).status).toBe("NOT_STARTED");
    await acceptAllFields(person, { proposalId });
    await applyProposal(person, { proposalId });
    expect(await read(id)).toMatchObject({ status: "FAILED", failureReason: "Portal was down" });
    const retry = (await taskStatusProposalTool.run(agent, { taskId: id, action: "retry" })) as { proposalId: string };
    await acceptAllFields(person, { proposalId: retry.proposalId });
    await applyProposal(person, { proposalId: retry.proposalId });
    expect(await read(id)).toMatchObject({ status: "NOT_STARTED", failureReason: null });
  });
});
