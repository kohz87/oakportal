import type { Prisma } from "@/generated/prisma/client";
import { singaporeDayStart } from "./singapore-day-start";
import { codeWhere } from "./code-where";
import type { AuditFilter } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";
import { DAY_MS } from "@/lib/time/ms-constants";


// The Prisma where for the audit list and export. Dates are whole Singapore days, both ends included.
// The workspace is added by the scoped client, so it is not set here.
export function buildAuditWhere(filter: AuditFilter): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};
  if (filter.actor) where.actorName = { contains: escapeLike(filter.actor), mode: "insensitive" };
  // Both are ANDed as a list, because each may be an OR of its own.
  const named: Prisma.AuditLogWhereInput[] = [];
  if (filter.resource) named.push(codeWhere("resource", filter.resource));
  if (filter.action) named.push(codeWhere("action", filter.action.trim().replace(/\s+/g, "_")));
  if (named.length > 0) where.AND = named;
  if (filter.channel) where.channel = filter.channel;
  if (filter.from || filter.to) {
    const at: Prisma.DateTimeFilter = {};
    if (filter.from) at.gte = singaporeDayStart(filter.from);
    if (filter.to) at.lt = new Date(singaporeDayStart(filter.to).getTime() + DAY_MS);
    where.at = at;
  }
  return where;
}
