import Link from "next/link";
import { Pill } from "@/components/ui";
import type { TaskRowView } from "../_lib/to-task-view";

export interface TaskBoardCardProps {
  task: TaskRowView;
}

// One task on the board. The whole card is a link to the task page.
export function TaskBoardCard({ task }: TaskBoardCardProps) {
  return (
    <Link href={"/tasks/" + task.id} className="card" style={{ padding: 12, gap: 6, color: "inherit", boxShadow: "none" }}>
      <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <b>{task.companyName}</b>
        <Pill tone={task.statusTone}>{task.statusLabel}</Pill>
      </span>
      <span className="mut">{task.title}</span>
      <span style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
        <span>{task.ownerName}</span>
        <span>{task.dueLabel}</span>
      </span>
    </Link>
  );
}
