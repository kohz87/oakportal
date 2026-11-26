import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Reusable partials in the workspace, handed to the template renderer for {{partial}} references.
export async function loadPartials(ctx: Ctx) {
  return getScopedDb(ctx).templatePartial.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } });
}

