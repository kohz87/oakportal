import type { Prisma } from "@/generated/prisma/client";
import { rosterSearchWhere } from "./roster-search-where";
import { serviceStatusWhere } from "./service-status-where";
import type { ServiceStatusFilter } from "./schemas";

// The services the Services page lists for a status and a search: live companies only; the search matches the service
// name, the company name or the UEN, ignoring case (the database does the matching, the same rule as matchesServiceSearch).
export function rosterServiceWhere(status: ServiceStatusFilter, q: string | undefined): Prisma.ClientServiceWhereInput {
  return { ...serviceStatusWhere(status), company: { deletedAt: null }, ...rosterSearchWhere(q) };
}
