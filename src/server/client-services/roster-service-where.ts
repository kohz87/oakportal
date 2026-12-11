import type { Prisma } from "@/generated/prisma/client";
import { rosterSearchWhere } from "./roster-search-where";
import { serviceStatusWhere } from "./service-status-where";
import type { ServiceStatusFilter } from "./schemas";

// The services the Services page lists for a status, a search and (when picked) one company: live companies only; the search matches the service
// name, the company name or the UEN, ignoring case (the database does the matching, the same rule as matchesServiceSearch).
export function rosterServiceWhere(status: ServiceStatusFilter, q: string | undefined, companyId?: string): Prisma.ClientServiceWhereInput {
  return { ...serviceStatusWhere(status), company: { deletedAt: null }, ...(companyId ? { companyId } : {}), ...rosterSearchWhere(q) };
}
