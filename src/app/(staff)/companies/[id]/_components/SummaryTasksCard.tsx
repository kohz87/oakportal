import Link from "next/link";
import { Card, ListRow, Pill } from "@/components/ui";
import { taskStatusView } from "../../../tasks/_lib/task-status-view";
import type { OverviewData } from "./load-overview-data";

const SHOWN = 5;

// "Tasks": the first open tasks for this company (the count is of all of them), each opening its task page. Hidden when the person cannot read tasks.
export function SummaryTasksCard({ companyId, data, canCreate = false }: { companyId: string; data: OverviewData; canCreate?: boolean }) {
  if (!data.tasks) return null;
  const { rows: open, open: openCount } = data.tasks;
  return (
    <Card title="Tasks" subtitle={openCount === 1 ? "1 open task" : openCount + " open tasks"} actions={<Link href={"/companies/" + companyId + "?tab=tasks"}>All tasks</Link>}>
      <div className="list">
        {open.slice(0, SHOWN).map((task) => {
          const view = taskStatusView(task.status);
          return (
            <ListRow
              key={task.id}
              href={"/tasks/" + task.id}
              title={task.title}
              subtitle={(task.currentStage?.name ?? task.pipeline?.name ?? "Ad hoc task") + (task.owner?.name ? " · " + task.owner.name : " · Unassigned")}
              right={<Pill tone={view.tone}>{view.label}</Pill>}
            />
          );
        })}
        {openCount === 0 ? <div className="empty">{canCreate ? "No open tasks. Use New task above to start one." : "No open tasks."}</div> : null}
      </div>
    </Card>
  );
}
