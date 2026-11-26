import Link from "next/link";
import { Pill } from "@/components/ui";
import type { TaskRowView } from "../_lib/to-task-view";

export interface TaskBoardCardProps {
  task: TaskRowView;
}

// One task on the board. The whole card is a link to the task page. The company name has its own
// line; the status pill sits on the meta row below so it never shrinks next to a long name.
export function TaskBoardCard({ task }: TaskBoardCardProps) {
  return (
    <Link href={"/tasks/" + task.id} className="card board-card">
      <b className="board-co">{task.companyName}</b>
      <span className="mut">{task.title}</span>
      <span className="board-meta">
        <Pill tone={task.statusTone}>{task.statusLabel}</Pill>
        <span className="mut">{task.dueLabel}</span>
      </span>
      <span className="board-foot">
        <span>{task.ownerName}</span>
      </span>
    </Link>
  );
}
