import type { Prisma } from "@/generated/prisma/client";
import { singaporeDayStart } from "./singapore-day-start";
import type { AuditFilter } from "./schemas";

const DAY_MS = 24 * 60 * 60 * 1000;

// The Prisma where for the audit list and export. Dates are whole Singapore days, both ends included.
// The workspace is added by the scoped client, so it is not set here.
export function buildAuditWhere(filter: AuditFilter): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};
  if (filter.actor) where.actorName = { contains: filter.actor, mode: "insensitive" };
  if (filter.resource) where.resource = { contains: filter.resource, mode: "insensitive" };
  if (filter.action) where.action = { contains: filter.action, mode: "insensitive" };
  if (filter.channel) where.channel = filter.channel;
  if (filter.from || filter.to) {
    const at: Prisma.DateTimeFilter = {};
    if (filter.from) at.gte = singaporeDayStart(filter.from);
    if (filter.to) at.lt = new Date(singaporeDayStart(filter.to).getTime() + DAY_MS);
    where.at = at;
  }
  return where;
}
