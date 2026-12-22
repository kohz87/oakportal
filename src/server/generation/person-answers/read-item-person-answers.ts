import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import { itemPersonAnswers } from "./item-person-answers";

// The answers to the per-person questions kept with one batch item when the batch was started, read from the database.
export async function readItemPersonAnswers(ctx: Ctx, itemId: string): Promise<OakDocPersonAnswers> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { id: itemId }, select: { configuration: true } });
  return itemPersonAnswers(item?.configuration);
}
