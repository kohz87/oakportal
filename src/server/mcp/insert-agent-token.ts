import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { insertAgentTokenIn, type InsertAgentTokenInput } from "./insert-agent-token-in";

export type { InsertAgentTokenInput };

// Stores a token's hash and prefix and its audit entry in one transaction. The clear token is never passed in here.
export async function insertAgentToken(ctx: Ctx, input: InsertAgentTokenInput) {
  return getScopedDb(ctx).$transaction((tx) => insertAgentTokenIn(tx, ctx, input));
}
