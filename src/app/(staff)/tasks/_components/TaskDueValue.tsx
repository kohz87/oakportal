import { Pill } from "@/components/ui";

export interface TaskDueValueProps {
  dueLabel: string;
  overdue: boolean;
}

// A task's due date. When it is late, a red Overdue pill sits beside the date.
export function TaskDueValue({ dueLabel, overdue }: TaskDueValueProps) {
  if (overdue) {
    return (
      <span className="due-set">
        <Pill tone="red">Overdue</Pill>
        <span>{dueLabel}</span>
      </span>
    );
  }
  return <span>{dueLabel}</span>;
}
