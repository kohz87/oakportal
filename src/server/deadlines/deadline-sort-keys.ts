import { z } from "zod";

// The columns of the Deadlines table that sort it (table column keys, so also the ?sort= values). Owner, who files and the action
// column do not sort.
export const DEADLINE_SORT_KEYS = ["company", "deadline", "period", "due", "status"] as const;

export const deadlineSortSchema = z.object({ key: z.enum(DEADLINE_SORT_KEYS), dir: z.enum(["asc", "desc"]) });
