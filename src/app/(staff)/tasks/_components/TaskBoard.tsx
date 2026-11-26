import { EmptyState, Pill } from "@/components/ui";
import type { BoardColumn } from "../_lib/group-tasks-for-board";
import { TaskBoardCard } from "./TaskBoardCard";

export interface TaskBoardProps {
  columns: BoardColumn[];
}

// Board view: one column per stage, with a card per task.
export function TaskBoard({ columns }: TaskBoardProps) {
  if (columns.length === 0) {
    return <EmptyState title="No tasks match" description="Try another filter, or create a task." />;
  }
  return (
    <div className="grid min-230">
      {columns.map((column) => (
        <section key={column.label} className="card board-col" aria-label={column.label}>
          <div className="card-h">
            <h3>{column.label}</h3>
            <Pill tone="grey">{column.tasks.length}</Pill>
          </div>
          {column.tasks.map((task) => (
            <TaskBoardCard key={task.id} task={task} />
          ))}
        </section>
      ))}
    </div>
  );
}
