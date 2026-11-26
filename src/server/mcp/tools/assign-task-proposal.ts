import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { TASK_OWNER_KEY } from "@/server/intake/appliers/agent-write-field-keys";
import { ensureTaskOwnerMember } from "@/server/tasks/ensure-task-owner-member";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes a new owner for a task (null clears it). The owner must be an active member; the proposal shows the owner's name.
export const assignTaskProposalTool = defineMcpTool({
  name: "assign_task_proposal",
  inputShape: {
    taskId: z.string().trim().min(1).max(64),
    ownerId: z.string().trim().min(1).max(64).nullable(),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "tasks", "update");
    const task = await getScopedDb(ctx).task.findFirst({
      where: { id: args.taskId, deletedAt: null },
      select: { id: true, title: true, ownerId: true, companyId: true },
    });
    if (!task) throw new NotFoundError("Task not found.");
    await ensureTaskOwnerMember(ctx, args.ownerId);
    const ownerName = args.ownerId === null ? "No owner" : (await listWorkspaceMembers(ctx)).find((m) => m.id === args.ownerId)?.name ?? "Owner";
    return createAgentProposal(ctx, {
      resource: "tasks",
      title: "Assign task: " + task.title.slice(0, 200),
      summary: "Proposed to assign " + task.title.slice(0, 120) + " to " + ownerName,
      companyId: task.companyId,
      changes: { op: "assignTask", taskId: task.id, fromOwnerId: task.ownerId },
      fields: [{ fieldKey: TASK_OWNER_KEY, label: "Owner", incomingValue: { ownerId: args.ownerId, name: ownerName } }],
    });
  },
});
