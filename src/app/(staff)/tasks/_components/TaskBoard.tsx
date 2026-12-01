import { EmptyState, Pill } from "@/components/ui";
import type { BoardColumn } from "../_lib/group-tasks-for-board";
import { taskDrawerHref } from "../_lib/task-drawer-href";
import { TaskBoardCard } from "./TaskBoardCard";

export interface TaskBoardProps {
  columns: BoardColumn[];
  /** The /tasks link with the current filters; a card adds ?task= to it. */
  hrefBase: string;
}

const COLUMN_CAP = 10;

// Board view: one column per stage of one pipeline, with a card per task. A long column shows its first ten; the rest sit under "Show all".
export function TaskBoard({ columns, hrefBase }: TaskBoardProps) {
  if (columns.length === 0) {
    return <EmptyState title="No tasks to show" description="Create a task from a pipeline, or try another filter." />;
  }
  return (
    <div className="grid min-230">
      {columns.map((column) => (
        <section key={column.label} className="card board-col" aria-label={column.label}>
          <div className="card-h">
            <h2>{column.label}</h2>
            <Pill tone="grey">{column.tasks.length}</Pill>
          </div>
          {column.tasks.length === 0 ? <p className="mut">No tasks here</p> : null}
          {column.tasks.slice(0, COLUMN_CAP).map((task) => (
            <TaskBoardCard key={task.id} task={task} href={taskDrawerHref(hrefBase, task.id)} />
          ))}
          {column.tasks.length > COLUMN_CAP ? (
            <details className="board-more">
              <summary>Show all {column.tasks.length}</summary>
              {column.tasks.slice(COLUMN_CAP).map((task) => (
                <TaskBoardCard key={task.id} task={task} href={taskDrawerHref(hrefBase, task.id)} />
              ))}
            </details>
          ) : null}
        </section>
      ))}
    </div>
  );
}
