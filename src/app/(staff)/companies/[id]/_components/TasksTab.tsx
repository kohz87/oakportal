import Link from "next/link";
import { Card, EmptyState } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { countNoun } from "@/lib/labels/count-noun";
import { hasPermission } from "@/lib/permissions/has-permission";
import { toTaskView } from "../../../tasks/_lib/to-task-view";
import { CompanyNewTask } from "./CompanyNewTask";
import { loadCompanyTasks, TASKS_SHOWN } from "./load-company-tasks";
import type { TaskShow } from "./task-show";
import { TasksList } from "./TasksList";
import { TasksShowChips } from "./TasksShowChips";

export interface TasksTabProps {
  companyId: string;
  companyName: string;
  ctx: Ctx;
  show: TaskShow;
}

// The Tasks tab: this company's tasks (open first, Done or All), each opening its task. Without the right to read tasks it says so.
export async function TasksTab({ companyId, companyName, ctx, show }: TasksTabProps) {
  const canCreate = await hasPermission(ctx, "tasks", "create");
  const result = await loadCompanyTasks(ctx, companyId, show);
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
      {result.total > TASKS_SHOWN ? (
        <p className="foot-note">
          {`Showing the first ${TASKS_SHOWN} of ${result.total}. `}
          <Link href={"/tasks?company=" + companyId}>Open all in Tasks</Link>
        </p>
      ) : null}
    </Card>
  );
}
