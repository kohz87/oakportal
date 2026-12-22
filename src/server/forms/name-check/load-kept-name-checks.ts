import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readKeptNameChecks } from "./read-kept-name-checks";
import type { KeptNameChecks } from "./kept-name-checks-keys";

// The name checks kept on a draft. A draft that is gone keeps none, so every name is checked again.
export async function loadKeptNameChecks(ctx: Ctx, draftId: string): Promise<KeptNameChecks> {
  const row = await getScopedDb(ctx).formDraft.findFirst({ where: { id: draftId }, select: { metadata: true } });
  return readKeptNameChecks(row?.metadata ?? null);
}
