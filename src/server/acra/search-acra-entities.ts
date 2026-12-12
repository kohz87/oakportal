import type { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { acraSearchSchema } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";

export type AcraSearchInput = z.input<typeof acraSearchSchema>;

export const ACRA_SEARCH_LIMIT = 50;

// Matches entity names (contains, any case) and UEN prefixes. An empty query lists the first entities by name.
// Returns up to 51 rows: one more than the limit, so the page can tell there are more.
export async function searchAcraEntities(ctx: Ctx, input: AcraSearchInput) {
  const { query } = parseOrThrow(acraSearchSchema, input);
  await requirePermission(ctx, "acra", "read");
  return getScopedDb(ctx).acraEntity.findMany({
    where: query
      ? {
          OR: [
            { entityName: { contains: escapeLike(query), mode: "insensitive" } },
            { uen: { startsWith: escapeLike(query.toUpperCase()) } },
          ],
        }
      : {},
    orderBy: { entityName: "asc" },
    take: ACRA_SEARCH_LIMIT + 1,
    select: {
      uen: true,
      entityName: true,
      entityStatus: true,
      entityType: true,
      companyTypeDescription: true,
      registrationIncorporateDate: true,
      primarySsicCode: true,
      primarySsicDescription: true,
      postalCode: true,
      address: true,
      dataAsOf: true,
    },
  });
}
