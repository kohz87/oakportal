import { Card, EmptyState, Pager } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { countNoun } from "@/lib/labels/count-noun";
import { hasPermission } from "@/lib/permissions/has-permission";
import { toTaskView } from "../../../tasks/_lib/to-task-view";
import { CompanyNewTask } from "./CompanyNewTask";
import { loadCompanyTasks } from "./load-company-tasks";
import { TASKS_PAGE_SIZE } from "./load-task-window";
import type { TaskShow } from "./task-show";
import { taskShowHref } from "./task-show-href";
import { TasksList } from "./TasksList";
import { TasksShowChips } from "./TasksShowChips";

export interface TasksTabProps {
  companyId: string;
  companyName: string;
  ctx: Ctx;
  show: TaskShow;
  /** ?page= on the company page, from 1. */
  page?: number;
}

// The Tasks tab: this company's tasks (open first, Done or All), each opening its task. Without the right to read tasks it says so.
export async function TasksTab({ companyId, companyName, ctx, show, page = 1 }: TasksTabProps) {
  const canCreate = await hasPermission(ctx, "tasks", "create");
  const result = await loadCompanyTasks(ctx, companyId, show, page);
  if (!result) {
    return (
      <Card title="Tasks">
        <EmptyState title="You cannot see tasks. Ask an admin for access." />
      </Card>
    );
  }
  const rows = result.rows.map((row) => toTaskView(row));
  const subtitle = countNoun(result.total, "task");
  return (
    <Card
      title="Tasks"
      subtitle={subtitle}
      actions={canCreate ? <CompanyNewTask companyId={companyId} companyName={companyName} secondary /> : undefined}
    >
      <TasksShowChips companyId={companyId} show={show} />
      <TasksList rows={rows} show={show} canCreate={canCreate} />
      <Pager page={result.page} pageSize={TASKS_PAGE_SIZE} total={result.total} baseHref={taskShowHref(companyId, show)} noun={["task", "tasks"]} label="Task pages" />
    </Card>
  );
}
