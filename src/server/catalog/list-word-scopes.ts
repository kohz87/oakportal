import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readWordSection } from "@/server/templates/word-section/read-word-section";

// problem: why Convert can't bring it over, or null; tryAgain: only because its file could not be read just now; changes: what would print otherwise than in Word.
export type WordScope = { id: string; version: number; problem: string | null; tryAgain: boolean; changes: string[] };

// The scopes of work the services of the catalogue use that are still Word files from Oakcloud. Each file is read once and kept (read-converted-word.ts).
export async function listWordScopes(ctx: Ctx): Promise<WordScope[]> {
  await requirePermission(ctx, "partials", "read");
  const db = getScopedDb(ctx);
  const used = await db.serviceVariant.findMany({ where: { deletedAt: null, sowPartialId: { not: null } }, select: { sowPartialId: true }, distinct: ["sowPartialId"] });
  const rows = await db.templatePartial.findMany({
    where: { deletedAt: null, id: { in: used.flatMap((row) => row.sowPartialId ?? []) } },
    select: { id: true, version: true, contentJson: true, placeholders: true },
  });
  const scopes: WordScope[] = [];
  for (const row of rows) {
    if (!isOakDocTemplate(row.contentJson)) continue;
    const read = await readWordSection(row, true);
    scopes.push({ id: row.id, version: row.version, ...("problem" in read ? { problem: read.problem, tryAgain: read.tryAgain === true, changes: [] } : { problem: null, tryAgain: false, changes: read.changes }) });
  }
  return scopes;
}
