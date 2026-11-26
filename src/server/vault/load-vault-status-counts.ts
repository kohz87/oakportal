import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildVaultWhere } from "./vault-list-where";
import { STATUS_FILTER_KEYS, type StatusFilterKey } from "./vault-status-groups";

// Count per queue tile. Each tile counts the whole vault, so the tiles do not change with the other filters.
export async function loadVaultStatusCounts(ctx: Ctx): Promise<Record<StatusFilterKey, number>> {
  const scoped = getScopedDb(ctx);
  const counts = await Promise.all(
    STATUS_FILTER_KEYS.map((status) => scoped.document.count({ where: buildVaultWhere({ status }) })),
  );
  return Object.fromEntries(STATUS_FILTER_KEYS.map((key, index) => [key, counts[index]])) as Record<
    StatusFilterKey,
    number
  >;
}
