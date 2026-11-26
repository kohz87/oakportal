import type { getScopedDb } from "@/lib/db/scoped";
import { pickCurrentStage } from "@/server/tasks/pick-current-stage";

type ScopedDb = ReturnType<typeof getScopedDb>;

export type LinkedTask = { id: string; title: string; status: string; stageName: string | null; stageStatus: string | null };

// The open task (not completed or cancelled) linked to each deadline, with its current stage, so a list can show progress.
// When several are open the newest wins.
export async function loadLinkedTasks(scoped: ScopedDb, deadlineIds: string[]): Promise<Map<string, LinkedTask>> {
  const out = new Map<string, LinkedTask>();
  if (deadlineIds.length === 0) return out;
  const tasks = await scoped.task.findMany({
    where: { deadlineOccurrenceId: { in: deadlineIds }, deletedAt: null, status: { notIn: ["COMPLETED", "CANCELLED"] } },
    orderBy: [{ createdAt: "asc" }],
    select: { id: true, title: true, status: true, deadlineOccurrenceId: true },
  });
  if (tasks.length === 0) return out;
  const stages = await scoped.taskStage.findMany({
    where: { taskId: { in: tasks.map((t) => t.id) } },
    select: { taskId: true, name: true, position: true, status: true },
  });
  for (const task of tasks) {
    if (!task.deadlineOccurrenceId) continue;
    const current = pickCurrentStage(stages.filter((stage) => stage.taskId === task.id));
    out.set(task.deadlineOccurrenceId, {
      id: task.id,
      title: task.title,
      status: task.status,
      stageName: current?.name ?? null,
      stageStatus: current?.status ?? null,
    });
  }
  return out;
}
