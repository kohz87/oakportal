import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { clauseVersionsSchema } from "@/lib/templates/sections/clause-versions-schema";

export interface ChangedClauses {
  // Clauses with other wording now than when the version was kept, by the name people see.
  changed: string[];
  // Clauses the text names that are no longer there: restoring the version would leave a gap.
  missing: string[];
}

// What has happened since to the standard clauses a version was kept with. A clause is looked up by its reference name, because that is
// how the text finds it; the id tells a new clause that took over an old one's name. Call it for a version the caller may read.
export async function findChangedClauses(ctx: Ctx, clauseVersions: unknown): Promise<ChangedClauses> {
  const kept = clauseVersionsSchema.catch([]).parse(clauseVersions);
  if (kept.length === 0) return { changed: [], missing: [] };
  const rows = await getScopedDb(ctx).templatePartial.findMany({
    where: { deletedAt: null, name: { in: kept.map((clause) => clause.name) } },
    select: { id: true, name: true, displayName: true, version: true },
  });
  const live = new Map(rows.map((row) => [row.name, row]));
  return {
    changed: kept.flatMap((clause) => {
      const now = live.get(clause.name);
      return now && (now.id !== clause.partialId || now.version !== clause.version) ? [now.displayName ?? now.name] : [];
    }),
    missing: kept.filter((clause) => !live.has(clause.name)).map((clause) => clause.name),
  };
}
