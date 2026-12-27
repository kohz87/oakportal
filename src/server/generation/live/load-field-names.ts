import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { liveFieldNames } from "@/lib/live-doc/live-field-names";

// What a document that was made calls these fields (live-field-names.ts).
export async function loadFieldNames(ctx: Ctx, documentId: string | null, keys: readonly string[]): Promise<Record<string, string>> {
  if (!documentId || keys.length === 0) return {};
  const document = await getScopedDb(ctx).generatedDocument.findFirst({ where: { id: documentId }, select: { liveState: true } });
  return liveFieldNames(document?.liveState, keys);
}
