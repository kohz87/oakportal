import type { Prisma, TaskStatus } from "@/generated/prisma/client";
import { dueThisWeekRange } from "./due-this-week-range";
import { overdueBefore } from "./overdue-before";
import { escapeLike } from "@/lib/db/escape-like";

export type QuickFilter = "mine" | "dueThisWeek" | "waitingOnClient" | "overdue";

export type TaskListFilters = {
  status?: TaskStatus;
  companyId?: string;
  ownerId?: string;
  pipelineId?: string;
  quick?: QuickFilter;
  search?: string;
  dueFrom?: Date;
  dueTo?: Date;
  /** Leaves cancelled tasks out unless a status is asked for. */
  hideCancelled?: boolean;
  /** Only tasks still to do, unless a status is asked for. */
  open?: boolean;
};

const OPEN_TASK_STATUSES: TaskStatus[] = ["NOT_STARTED", "IN_PROGRESS", "PAUSED", "WAITING_ON_CLIENT", "FAILED"];

// Builds the where clause for task lists and counts. Live tasks only. The scoped client adds workspaceId.
export function buildTaskWhere(filters: TaskListFilters, now: Date, userId: string | null): Prisma.TaskWhereInput {
  // Tasks of a soft-deleted company are hidden; tasks with no company stay.
  const and: Prisma.TaskWhereInput[] = [{ OR: [{ companyId: null }, { company: { deletedAt: null } }] }];
  if (filters.status) and.push({ status: filters.status });
  else if (filters.open) and.push({ status: { in: OPEN_TASK_STATUSES } });
  else if (filters.hideCancelled) and.push({ status: { not: "CANCELLED" } });
  if (filters.companyId) and.push({ companyId: filters.companyId });
  if (filters.ownerId) and.push({ ownerId: filters.ownerId });
  if (filters.pipelineId) and.push({ pipelineVersion: { pipelineId: filters.pipelineId } });
  if (filters.dueFrom || filters.dueTo) {
    and.push({
      dueDate: {
        ...(filters.dueFrom ? { gte: filters.dueFrom } : {}),
        ...(filters.dueTo ? { lte: filters.dueTo } : {}),
      },
    });
  }
  const search = filters.search?.trim();
  if (search) {
    and.push({
      OR: [
        { title: { contains: escapeLike(search), mode: "insensitive" } },
        { company: { name: { contains: escapeLike(search), mode: "insensitive" } } },
        { pipelineVersion: { pipeline: { name: { contains: escapeLike(search), mode: "insensitive" } } } },
      ],
    });
  }
  if (filters.quick === "mine") {
    and.push(userId ? { ownerId: userId } : { id: { in: [] } });
  } else if (filters.quick === "dueThisWeek") {
    // Only work still to do: a completed or cancelled task is not due any more.
    and.push({ dueDate: dueThisWeekRange(now), status: { in: OPEN_TASK_STATUSES } });
  } else if (filters.quick === "waitingOnClient") {
    and.push({ OR: [{ status: "WAITING_ON_CLIENT" }, { stages: { some: { status: "WAITING" } } }] });
  } else if (filters.quick === "overdue") {
    and.push({ dueDate: { lt: overdueBefore(now) }, status: { in: OPEN_TASK_STATUSES } });
  }
  return { deletedAt: null, AND: and };
}
