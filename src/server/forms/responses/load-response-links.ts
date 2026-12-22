import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ResponseLinks } from "./lock-response-link";
import { resolveResponseLinks, type StoredResponseLinks } from "./resolve-response-links";

export type { StoredResponseLinks };

// The company and contact each response shows (NF13): the rule is resolveResponseLinks.
export async function loadResponseLinks(ctx: Ctx, rows: readonly StoredResponseLinks[]): Promise<Map<string, ResponseLinks>> {
  return resolveResponseLinks(getScopedDb(ctx), rows);
}
