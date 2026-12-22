import type { Prisma } from "@/generated/prisma/client";
import { auditKindWhere } from "./audit-kind-where";
import type { AuditKind } from "./audit-kind-rules";

// The filter of one resource's history (and an optional kind), shared by the list and its count so a pager's total is the list's own.
export function auditResourceWhere(input: { resource: string; resourceId: string; kind?: AuditKind }): Prisma.AuditLogWhereInput {
  return { AND: [{ resource: input.resource, resourceId: input.resourceId }, ...(input.kind ? [auditKindWhere(input.kind)] : [])] };
}
