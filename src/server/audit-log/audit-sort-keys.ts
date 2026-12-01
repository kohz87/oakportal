import { z } from "zod";

// The audit tables' columns that sort them (the table's column keys, so also the ?sort= values). The setup audit log and a company's
// history use different keys for the same columns. A key that is not one of these leaves the list newest first.
export const AUDIT_SORT_KEYS = ["time", "action", "summary", "actor", "source", "when", "actionLabel", "what", "who", "channel"] as const;

export const auditSortSchema = z.object({ key: z.string().max(40), dir: z.enum(["asc", "desc"]) });

export type AuditSort = z.output<typeof auditSortSchema>;
