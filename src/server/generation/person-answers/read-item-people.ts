import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The party keys a batch item was made for, per section tag (configuration.people). Null when the item has none (made before people were
// picked, or an agent or engagement letter): those render the old way. Damaged data reads as null too.
export async function readItemPeople(ctx: Ctx, itemId: string): Promise<Record<string, string[]> | null> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { id: itemId }, select: { configuration: true } });
  const configuration = item?.configuration;
  if (!configuration || typeof configuration !== "object" || Array.isArray(configuration)) return null;
  const people = (configuration as { people?: unknown }).people;
  if (!people || typeof people !== "object" || Array.isArray(people)) return null;
  const result: Record<string, string[]> = {};
  for (const [tag, keys] of Object.entries(people)) {
    if (!Array.isArray(keys) || !keys.every((key) => typeof key === "string")) return null;
    result[tag] = keys as string[];
  }
  return result;
}
