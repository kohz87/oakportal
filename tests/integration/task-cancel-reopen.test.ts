import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { cancelTask } from "@/server/tasks/cancel-task";
import { createTask } from "@/server/tasks/create-task";
import { reopenTask } from "@/server/tasks/reopen-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["pipelines", "READ"],
  ["pipelines", "CREATE"],
  ["pipelines", "UPDATE"],
  ["tasks", "READ"],
  ["tasks", "CREATE"],
  ["tasks", "UPDATE"],
];

let workspaceId: string;
let ctx: ReturnType<typeof personCtx>;
let readOnly: ReturnType<typeof personCtx>;
let agent: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("task-cancel-reopen");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
  agent = { ...ctx, actor: "agent", channel: "mcp", actorName: "Score" };
  const readRole = await makeRole(ws.id, [["tasks", "READ"]]);
  const reader = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(reader.id, ws.id, readRole.id);
  readOnly = personCtx(reader.id, ws.id, readRole.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

async function newTask(title: string): Promise<string> {
  return ((await createTask(ctx, { title, internal: true })) as { id: string }).id;
}

async function statusOf(taskId: string): Promise<string> {
  return (await db.task.findUniqueOrThrow({ where: { id: taskId } })).status;
}

describe("cancelling and reopening a task", () => {
  it("refuses to cancel without a reason and leaves the task as it was", async () => {
    const taskId = await newTask("Send the renewal letter");
    await expect(cancelTask(ctx, { taskId })).rejects.toBeInstanceOf(ValidationError);
    await expect(cancelTask(ctx, { taskId, reason: "   " })).rejects.toBeInstanceOf(ValidationError);
    expect(await statusOf(taskId)).toBe("NOT_STARTED");
  });

  it("cancels with a reason and keeps the reason in the audit history", async () => {
    const taskId = await newTask("Prepare the board pack");
    expect((await cancelTask(ctx, { taskId, reason: "Client moved to another firm" })).status).toBe("CANCELLED");
    expect(await statusOf(taskId)).toBe("CANCELLED");
    const audit = await db.auditLog.findFirstOrThrow({
      where: { workspaceId, action: "TASK_STATUS_CHANGED", resourceId: taskId },
      orderBy: { at: "desc" },
    });
    expect(audit.after).toMatchObject({ status: "CANCELLED", cancellationReason: "Client moved to another firm" });
    expect(audit.summary).toContain("Client moved to another firm");
  });

  it("reopens a cancelled task to Not started (nothing done yet), with an audit row", async () => {
    const taskId = await newTask("Collect the signed minutes");
    await cancelTask(ctx, { taskId, reason: "Raised by mistake" });
    expect((await reopenTask(ctx, { taskId })).status).toBe("NOT_STARTED");
    expect(await statusOf(taskId)).toBe("NOT_STARTED");
    const audits = await db.auditLog.findMany({
      where: { workspaceId, action: "TASK_STATUS_CHANGED", resourceId: taskId },
      orderBy: { at: "asc" },
    });
    expect(audits.at(-1)?.summary).toContain("Reopened");
    expect(audits.at(-1)?.before).toMatchObject({ status: "CANCELLED" });
    expect(audits.at(-1)?.after).toMatchObject({ status: "NOT_STARTED" });
  });

  it("refuses to reopen a task that is not cancelled", async () => {
    const taskId = await newTask("File the charge");
    await expect(reopenTask(ctx, { taskId })).rejects.toBeInstanceOf(ValidationError);
    expect(await statusOf(taskId)).toBe("NOT_STARTED");
  });

  it("needs tasks:update to cancel or reopen", async () => {
    const taskId = await newTask("Renew the licence");
    await expect(cancelTask(readOnly, { taskId, reason: "Not needed" })).rejects.toBeInstanceOf(PermissionError);
    await cancelTask(ctx, { taskId, reason: "Not needed" });
    await expect(reopenTask(readOnly, { taskId })).rejects.toBeInstanceOf(PermissionError);
    expect(await statusOf(taskId)).toBe("CANCELLED");
  });

  it("refuses an agent reopening a task: a person only", async () => {
    const taskId = await newTask("Draft the minutes");
    await cancelTask(ctx, { taskId, reason: "Raised twice" });
    await expect(reopenTask(agent, { taskId })).rejects.toBeInstanceOf(PermissionError);
    expect(await statusOf(taskId)).toBe("CANCELLED");
  });
});
