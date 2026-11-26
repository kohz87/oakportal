import type { Prisma } from "@/generated/prisma/client";

// The columns of an audit row shown in the list. Before and after are only read for one entry.
export const AUDIT_LIST_SELECT = {
  id: true,
  at: true,
  actorName: true,
  actorType: true,
  channel: true,
  action: true,
  resource: true,
  resourceId: true,
  summary: true,
  proposalId: true,
} satisfies Prisma.AuditLogSelect;

export const AUDIT_EXPORT_SELECT = AUDIT_LIST_SELECT;
