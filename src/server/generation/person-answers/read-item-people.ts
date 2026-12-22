import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { itemPeople } from "./item-people";

// The party keys one batch item was made for (see itemPeople), read from the database.
export async function readItemPeople(ctx: Ctx, itemId: string): Promise<Record<string, string[]> | null> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { id: itemId }, select: { configuration: true } });
  return itemPeople(item?.configuration);
}
