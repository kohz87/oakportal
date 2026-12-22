import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { toJsonOrDbNull } from "@/server/forms/to-json-or-db-null";
import { loadLiveFieldValues } from "./appliers/load-live-field-values";
import { sameLiveValue } from "./appliers/same-live-value";
import { readAutoApplyMarks } from "./read-auto-apply-marks";

interface RefreshRow { id: string; fieldKey: string; currentValue: unknown; decision: string }

// When a pending form or BizFile item is opened, the "now" value of each field not rejected is read again from the record and
// saved, so the person decides against what is on file today and applying later can tell if it changed since. Returns the rows
// with the fresh values.
export async function refreshCurrentValues<T extends RefreshRow>(
  ctx: Ctx,
  proposal: { status: string; source: string; companyId: string | null; contactId: string | null; changes: unknown },
  rows: readonly T[],
): Promise<T[]> {
  if (proposal.status !== "PENDING" || !["FORM", "BIZFILE", "AUTOMATION"].includes(proposal.source)) return [...rows];
  // A field an automation filled in is closed: its current value stays as it was right after that write.
  const written = new Set(readAutoApplyMarks(proposal.changes).written);
  const open = rows.filter((row) => row.decision !== "REJECTED" && !written.has(row.id));
  if (open.length === 0) return [...rows];
  const live = await loadLiveFieldValues(ctx, proposal, open.map((row) => row.fieldKey));
  const scoped = getScopedDb(ctx);
  const fresh = new Map<string, unknown>();
  for (const row of open) {
    if (!(row.fieldKey in live) || sameLiveValue(row.currentValue, live[row.fieldKey])) continue;
    const value = live[row.fieldKey] ?? null;
    try {
      await scoped.proposalField.updateMany({ where: { id: row.id }, data: { currentValue: toJsonOrDbNull(value) } });
    } catch (err) {
      // A restore holds the workspace read-only: show the fresh value now and save it on a later open.
      if (!(err instanceof ConflictError)) throw err;
    }
    fresh.set(row.id, value);
  }
  return rows.map((row) => (fresh.has(row.id) ? { ...row, currentValue: fresh.get(row.id) } : row));
}
