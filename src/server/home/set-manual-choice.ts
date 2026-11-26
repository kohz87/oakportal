import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertScorePerson } from "@/server/score/assert-score-person";
import { itemKeySchema } from "./schemas";

// Remembers, for this person only, that they will do a Home item themselves. A personal view setting: it changes no
// client data, so it needs no permission beyond being signed in and writes no audit row.
export async function setManualChoice(ctx: Ctx, input: unknown): Promise<void> {
  const { itemKey } = parseOrThrow(itemKeySchema, input);
  const userId = assertScorePerson(ctx);
  await getScopedDb(ctx).scoreManualChoice.createMany({
    data: [{ workspaceId: ctx.workspaceId, userId, itemKey }],
    skipDuplicates: true,
  });
}
