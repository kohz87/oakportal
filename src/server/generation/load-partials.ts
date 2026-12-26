import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { repairSections } from "@/server/templates/convert-word/repair-sections";

// The sections of the workspace, handed to the template renderer for {{> name}} references. evenBinned: also those in the recycle bin, for a batch that was started before they went
// there (a section keeps its name there, so no two have the same). Without the mistakes of an old conversion.
export async function loadPartials(ctx: Ctx, evenBinned = false) {
  const db = getScopedDb(ctx);
  return repairSections(db, await db.templatePartial.findMany({ where: evenBinned ? {} : { deletedAt: null }, orderBy: { name: "asc" } }));
}

