import type { Prisma } from "@/generated/prisma/client";
import { sgToday } from "@/lib/deadlines/sg-today";

export type DeadlineFilters = {
  status?: ("OPEN" | "COMPLETED" | "WAIVED" | "CANCELLED")[];
  from?: Date;
  to?: Date;
  companyId?: string;
  ownerId?: string;
  serviceId?: string;
  overdue?: boolean;
  unconfirmed?: boolean;
  ruleCodes?: string[];
};

// Owner is the owner shown on the row: the monitoring owner, or the company owner when no monitoring owner is set.
// Deadlines of soft-deleted companies are left out. overdue means open and due before today (Singapore).
// Scoping to the workspace is added by getScopedDb.
export function buildDeadlineWhere(filters: DeadlineFilters): Prisma.DeadlineOccurrenceWhereInput {
  const and: Prisma.DeadlineOccurrenceWhereInput[] = [{ company: { deletedAt: null } }];
  if (filters.overdue) {
    and.push({ status: "OPEN", operativeDueDate: { lt: sgToday() } });
  } else if (filters.status && filters.status.length > 0) {
    and.push({ status: { in: filters.status } });
  }
  if (filters.from || filters.to) and.push({ operativeDueDate: { gte: filters.from, lte: filters.to } });
  if (filters.companyId) and.push({ companyId: filters.companyId });
  if (filters.ownerId) {
    and.push({
      OR: [
        { monitoringOwnerId: filters.ownerId },
        { monitoringOwnerId: null, company: { ownerUserId: filters.ownerId } },
      ],
    });
  }
  if (filters.unconfirmed) and.push({ status: "OPEN", filingStatusUnconfirmed: true });
  if (filters.ruleCodes && filters.ruleCodes.length > 0) and.push({ cycle: { rule: { code: { in: filters.ruleCodes } } } });
  if (filters.serviceId) and.push({ clientServiceId: filters.serviceId });
  return { AND: and };
}
