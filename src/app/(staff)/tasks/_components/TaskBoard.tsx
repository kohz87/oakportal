import type { CSSProperties } from "react";
import { EmptyState, Pill } from "@/components/ui";
import type { BoardColumn } from "../_lib/group-tasks-for-board";
import { TaskBoardCard } from "./TaskBoardCard";

export interface TaskBoardProps {
  columns: BoardColumn[];
}

const GRID_STYLE = { "--min": "230px" } as CSSProperties;
const COLUMN_STYLE: CSSProperties = { background: "var(--soft)", padding: 12, gap: 10 };

// Board view: one column per stage, with a card per task.
export function TaskBoard({ columns }: TaskBoardProps) {
  if (columns.length === 0) {
    return <EmptyState title="No tasks match" description="Try another filter, or create a task." />;
  }
  return (
    <div className="grid" style={GRID_STYLE}>
      {columns.map((column) => (
        <section key={column.label} className="card" aria-label={column.label} style={COLUMN_STYLE}>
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
