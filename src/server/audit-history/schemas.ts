import { z } from "zod";
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";
import { auditSortSchema } from "../audit-log/audit-sort-keys";
import { AUDIT_KINDS } from "./audit-kind-rules";

const auditKind = z.enum(AUDIT_KINDS);
const limit = z.number().int().min(1).max(200).default(50);

export const listAuditForResourceSchema = z.object({
  resource: z.enum(PERMISSION_RESOURCES),
  resourceId: z.string().min(1).max(64),
  kind: auditKind.optional(),
  limit,
  /** Which page of `limit` rows, from 1; the first page when not given. */
  page: z.number().int().min(1).max(100000).default(1),
  /** The column that orders the list; newest first when not given. */
  sort: auditSortSchema.optional(),
});

export const listAuditForCompanySchema = z.object({
  companyId: z.string().min(1).max(64),
  kind: auditKind.optional(),
  limit,
});

export const listCompanyHistorySchema = listAuditForCompanySchema.extend({
  page: z.number().int().min(1).max(1000).default(1),
  sort: auditSortSchema.optional(),
  /** Set to count the whole history too (for a pager); otherwise total is null. */
  withTotal: z.boolean().default(false),
});

export const listAuditForContactSchema = z.object({
  contactId: z.string().min(1).max(64),
  kind: auditKind.optional(),
  limit,
  page: z.number().int().min(1).max(100000).default(1),
  sort: auditSortSchema.optional(),
});
