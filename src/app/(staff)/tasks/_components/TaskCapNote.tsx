import { TASK_SORT_CAP } from "@/server/tasks/task-sort-cap";

// Shown when sorting by a column the database cannot order cut the list at the cap.
export function TaskCapNote() {
  return (
    <p className="sub" role="note">
      Showing the first {TASK_SORT_CAP.toLocaleString("en-SG")} tasks
    </p>
  );
}
