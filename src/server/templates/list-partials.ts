import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listPartialsSchema } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";

// Live partials in the workspace, by reference name. The search matches the reference or display name.
export async function listPartials(ctx: Ctx, input: unknown = {}) {
  const filter = parseOrThrow(listPartialsSchema, input);
  await requirePermission(ctx, "partials", "read");
  return getScopedDb(ctx).templatePartial.findMany({
    where: {
      deletedAt: null,
      ...(filter.category ? { category: filter.category } : {}),
      ...(filter.q
        ? {
            OR: [
              { name: { contains: escapeLike(filter.q), mode: "insensitive" as const } },
              { displayName: { contains: escapeLike(filter.q), mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    select: { id: true, name: true, displayName: true, description: true, category: true, version: true, updatedAt: true },
  });
}
