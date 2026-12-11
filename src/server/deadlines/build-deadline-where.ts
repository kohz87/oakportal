import type { Prisma } from "@/generated/prisma/client";
import { NO_OWNER } from "@/lib/deadlines/no-owner";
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
  pending?: boolean;
  needsCheck?: boolean;
  ruleCodes?: string[];
};

// Owner is the owner shown on the row: the monitoring owner, or the company owner when no monitoring owner is set.
// An ownerId of NO_OWNER means neither is set. Deadlines of soft-deleted companies are left out. overdue means open and due before today (Singapore).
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
  if (filters.ownerId === NO_OWNER) {
    and.push({ monitoringOwnerId: null, company: { ownerUserId: null } });
  } else if (filters.ownerId) {
    and.push({
      OR: [
        { monitoringOwnerId: filters.ownerId },
        { monitoringOwnerId: null, company: { ownerUserId: filters.ownerId } },
      ],
    });
  }
  // Pending filing: open, not yet late, and the date is settled (the rest of the open deadlines once Overdue and To be confirmed are taken out).
  if (filters.pending) {
    and.push({ status: "OPEN", operativeDueDate: { gte: sgToday() }, filingStatusUnconfirmed: false, periodProvisional: false });
  }
  // Date to check: every open deadline whose date needs checking, late or not.
  if (filters.needsCheck) and.push({ status: "OPEN", OR: [{ filingStatusUnconfirmed: true }, { periodProvisional: true }] });
  // To be confirmed: open, not yet late, and the date still needs checking (the same split deadlineStatusView shows on a row).
  if (filters.unconfirmed) {
    and.push({ status: "OPEN", operativeDueDate: { gte: sgToday() }, OR: [{ filingStatusUnconfirmed: true }, { periodProvisional: true }] });
  }
  if (filters.ruleCodes && filters.ruleCodes.length > 0) and.push({ cycle: { rule: { code: { in: filters.ruleCodes } } } });
  // A deadline belongs to a service when it owns it or is delivered by it.
  if (filters.serviceId) and.push({ OR: [{ clientServiceId: filters.serviceId }, { deliveryClientServiceId: filters.serviceId }] });
  return { AND: and };
}
