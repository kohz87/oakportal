import type { TaskStatus } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { statusInJson } from "./status-in-json";

const STATUSES: readonly string[] = ["NOT_STARTED", "IN_PROGRESS", "PAUSED", "WAITING_ON_CLIENT", "FAILED", "COMPLETED", "CANCELLED"];

// The status a task had just before it moved into its current one, read from its status-change history (nothing extra is stored). Only the newest
// entry counts, and only when it moved the task into its current status; older entries are never used. Null otherwise (for example a task that
// was never changed through the status actions, or whose status has changed some other way since).
export async function previousTaskStatus(tx: Pick<ScopedTx, "auditLog">, taskId: string, current: TaskStatus): Promise<TaskStatus | null> {
  const entries = await tx.auditLog.findMany({
    where: { action: "TASK_STATUS_CHANGED", resource: "tasks", resourceId: taskId },
    orderBy: [{ at: "desc" }, { id: "desc" }],
    take: 1,
    select: { before: true, after: true },
  });
  const latest = entries[0] && statusInJson(entries[0].after) === current ? entries[0] : null;
  const before = latest ? statusInJson(latest.before) : null;
  return before && STATUSES.includes(before) ? (before as TaskStatus) : null;
}
