import { Pill } from "@/components/ui";

export interface TaskDueValueProps {
  dueLabel: string;
  overdue: boolean;
}

// A task's due date, shown as a red Overdue pill when it is late.
export function TaskDueValue({ dueLabel, overdue }: TaskDueValueProps) {
  if (overdue) return <Pill tone="red">{"Overdue · " + dueLabel}</Pill>;
  return <span>{dueLabel}</span>;
}
