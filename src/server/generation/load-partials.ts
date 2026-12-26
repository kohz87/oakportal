import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The sections of the workspace, handed to the template renderer for {{> name}} references. evenBinned: also those in the recycle bin, for a batch that was started before they went
// there (a section keeps its name there, so no two have the same).
export async function loadPartials(ctx: Ctx, evenBinned = false) {
  return getScopedDb(ctx).templatePartial.findMany({ where: evenBinned ? {} : { deletedAt: null }, orderBy: { name: "asc" } });
}

