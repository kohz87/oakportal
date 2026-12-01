import { z } from "zod";
import { auditSortSchema } from "./audit-sort-keys";

export const AUDIT_CHANNEL_VALUES = ["PORTAL", "CLIENT_LINK", "MCP", "SCORE", "SYSTEM"] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const filterFields = {
  actor: z.string().trim().max(100).default(""),
  resource: z.string().trim().max(60).default(""),
  action: z.string().trim().max(100).default(""),
  channel: z.union([z.enum(AUDIT_CHANNEL_VALUES), z.literal("")]).default(""),
  from: z.union([z.string().regex(DAY, "Use a date."), z.literal("")]).default(""),
  to: z.union([z.string().regex(DAY, "Use a date."), z.literal("")]).default(""),
};

export const auditFilterSchema = z.object({
  ...filterFields,
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
  sort: auditSortSchema.optional(),
});

export const auditExportSchema = z.object(filterFields);

export const auditEntryIdSchema = z.object({
  entryId: z.string().min(1).max(64),
});

export type AuditFilter = z.output<typeof auditExportSchema>;
export type AuditPageFilter = z.output<typeof auditFilterSchema>;
export type AuditListInput = z.input<typeof auditFilterSchema>;
