import { humanizeEnum } from "@/lib/labels/humanize-enum";

export type TaskSortRow = {
  title: string;
  status: string;
  dueDate: Date | null;
  company: { name: string } | null;
  owner: { name: string | null } | null;
  currentStage: { name: string } | null;
};

// What a task sorts on under a column key: the words the table shows (company, status, stage, owner) or the stored value (title, due date).
export function taskSortValue(row: TaskSortRow, key: string): unknown {
  if (key === "companyName") return row.company?.name;
  if (key === "title") return row.title;
  if (key === "statusLabel") return humanizeEnum(row.status);
  if (key === "stageLabel") return row.currentStage?.name ?? (row.status === "COMPLETED" ? "Done" : null);
  if (key === "ownerName") return row.owner?.name;
  if (key === "dueLabel") return row.dueDate;
  return undefined;
}
