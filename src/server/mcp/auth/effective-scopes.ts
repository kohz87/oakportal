import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The tools this token may use right now. The token of the CURRENT Score connection (status CONNECTED and tokenId
// this token) follows the switches in Setup, so a tool switched on later needs no new token. Every other agent token
// keeps the scopes it was made with, so a hand-made token never gains a tool. A disconnected Score has no tokenId
// and its token is revoked, so the old token gets nothing. This includes act tools once an Admin switches them on:
// connecting Score is the Admin's choice to let it use whatever is on.
export async function effectiveScopes(
  ctx: Ctx,
  tokenId: string,
  scopes: readonly string[],
  enabled: readonly string[],
): Promise<string[]> {
  const isScore = await getScopedDb(ctx).scoreConnection.count({ where: { status: "CONNECTED", tokenId } });
  return isScore > 0 ? [...enabled] : [...scopes];
}
