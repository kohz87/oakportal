import { z } from "zod";

// The columns of the tasks table that sort it (the keys are the table's column keys, so they are also the ?sort= values). The latest note is
// worked out for display and does not sort.
export const TASK_SORT_KEYS = ["companyName", "title", "statusLabel", "stageLabel", "ownerName", "dueLabel"] as const;

export const taskSortSchema = z.object({ key: z.enum(TASK_SORT_KEYS), dir: z.enum(["asc", "desc"]) });
