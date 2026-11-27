import type { Prisma } from "@/generated/prisma/client";
import type { ServiceStatusFilter } from "./schemas";

// The client service rows a status switch shows. Archived is a removed (soft-deleted) service; All is every live
// service whatever its status; the others are live services in that status.
export function serviceStatusWhere(status: ServiceStatusFilter): Prisma.ClientServiceWhereInput {
  if (status === "archived") return { deletedAt: { not: null } };
  if (status === "all") return { deletedAt: null };
  const byStatus = { active: "ACTIVE", paused: "PAUSED", ended: "ENDED" } as const;
  return { deletedAt: null, status: byStatus[status] };
}
