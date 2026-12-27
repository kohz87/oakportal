import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadFieldNames } from "./load-field-names";

// What the document a batch item made calls these fields.
export async function loadItemFieldNames(ctx: Ctx, itemId: string, keys: readonly string[]): Promise<Record<string, string>> {
  if (keys.length === 0) return {};
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { id: itemId }, select: { generatedDocumentId: true } });
  return loadFieldNames(ctx, item?.generatedDocumentId ?? null, keys);
}
