import type { Prisma } from "@/generated/prisma/client";

export type DeadlineFilters = {
  status?: ("OPEN" | "COMPLETED" | "WAIVED" | "CANCELLED")[];
  from?: Date;
  to?: Date;
  companyId?: string;
  ownerId?: string;
  serviceId?: string;
};

// Owner means monitoringOwnerId. Scoping to the workspace is added by getScopedDb.
export function buildDeadlineWhere(filters: DeadlineFilters): Prisma.DeadlineOccurrenceWhereInput {
  const where: Prisma.DeadlineOccurrenceWhereInput = {};
  if (filters.status && filters.status.length > 0) where.status = { in: filters.status };
  if (filters.from || filters.to) where.operativeDueDate = { gte: filters.from, lte: filters.to };
  if (filters.companyId) where.companyId = filters.companyId;
  if (filters.ownerId) where.monitoringOwnerId = filters.ownerId;
  if (filters.serviceId) where.clientServiceId = filters.serviceId;
  return where;
}
