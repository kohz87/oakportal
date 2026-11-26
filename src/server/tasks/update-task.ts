import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { auditSnapshot } from "./audit-snapshot";
import { ensureCompanyInWorkspace } from "./ensure-company-in-workspace";
import { ensureDeadlineForTask } from "./ensure-deadline-for-task";
import { ensureTaskOwnerMember } from "./ensure-task-owner-member";
import { requireTaskRow } from "./require-task-row";
import { updateTaskSchema } from "./schemas";
import { proposeTaskChange } from "./propose-task-change";

// Changes task details: title, description, company, owner, due date, priority and the linked deadline.
export async function updateTask(ctx: Ctx, input: unknown) {
  const { taskId, ...patch } = parseOrThrow(updateTaskSchema, input);
  await requirePermission(ctx, "tasks", "update");
  await ensureTaskOwnerMember(ctx, patch.ownerId);
  if (ctx.actor === "agent") {
    return proposeTaskChange(ctx, { op: "updateTask", taskId, patch }, "Proposed a change to a task");
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await requireTaskRow(tx, taskId);
    if (patch.companyId) await ensureCompanyInWorkspace(tx, patch.companyId);
    const linkedDeadlineId = patch.deadlineOccurrenceId === undefined ? before.deadlineOccurrenceId : patch.deadlineOccurrenceId;
    const effectiveCompanyId = patch.companyId === undefined ? before.companyId : patch.companyId;
    if (linkedDeadlineId && (patch.deadlineOccurrenceId !== undefined || patch.companyId !== undefined)) {
      await ensureDeadlineForTask(tx, linkedDeadlineId, effectiveCompanyId);
    }
    const data: Prisma.TaskUncheckedUpdateInput = {};
    if (patch.title !== undefined) data.title = patch.title;
    if (patch.description !== undefined) data.description = patch.description;
    if (patch.companyId !== undefined) data.companyId = patch.companyId;
    if (patch.ownerId !== undefined) data.ownerId = patch.ownerId;
    if (patch.dueDate !== undefined) data.dueDate = patch.dueDate;
    if (patch.priority !== undefined) data.priority = patch.priority;
    if (patch.deadlineOccurrenceId !== undefined) data.deadlineOccurrenceId = patch.deadlineOccurrenceId;
    if (Object.keys(data).length === 0) return { id: taskId };
    const after = await tx.task.update({ where: { id: taskId }, data, select: { id: true, title: true } });
    const changed = Object.keys(data);
    await writeAudit(tx, ctx, {
      action: "TASK_UPDATED",
      resource: "tasks",
      resourceId: taskId,
      summary: "Updated task " + after.title,
      before: auditSnapshot(before, changed),
      after: auditSnapshot({ ...before, ...data }, changed),
    });
    return { id: taskId, title: after.title };
  });
}
