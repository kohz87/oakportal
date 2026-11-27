import Link from "next/link";
import { Pill } from "@/components/ui";
import type { TaskRowView } from "../_lib/to-task-view";

export interface TaskBoardCardProps {
  task: TaskRowView;
  /** Link that opens the task in the drawer. */
  href: string;
}

// One task on the board (mockup: company and status pill, the latest note, then owner and due date). The whole card opens the drawer.
export function TaskBoardCard({ task, href }: TaskBoardCardProps) {
  return (
    <Link href={href} className="card board-card">
      <span className="board-top">
        <b className="board-co">{task.companyName}</b>
        <Pill tone={task.statusTone}>{task.statusLabel}</Pill>
      </span>
      <span className="board-note">{task.latest}</span>
      <span className="board-foot">
        <span>{task.ownerName}</span>
        <span>{task.dueLabel}</span>
      </span>
    </Link>
  );
}
