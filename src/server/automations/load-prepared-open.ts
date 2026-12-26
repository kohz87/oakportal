import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { openPointsText } from "@/lib/live-doc/open-points-text";
import { loadOpenPoints } from "@/server/generation/load-open-points";

// What is open in the drafts a run prepared, in words and by document, for a person to see where they look at the run. A document that is complete, finalised or gone is not in it. The caller checks permissions.
export async function loadPreparedOpen(ctx: Ctx, documentIds: readonly string[]): Promise<Map<string, string>> {
  if (documentIds.length === 0) return new Map();
  const drafts = await getScopedDb(ctx).generatedDocument.findMany({ where: { id: { in: [...documentIds] }, status: "DRAFT", deletedAt: null }, select: { id: true } });
  const open = await loadOpenPoints(ctx, drafts.map(({ id }) => id));
  return new Map([...open].flatMap(([id, points]) => (openPointsText(points) ? [[id, openPointsText(points)]] : [])));
}
