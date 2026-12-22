import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ACRA_EXPORT_CAP, acraExportSchema } from "./schemas";
import { ACRA_SORT_KEYS } from "@/server/acra/acra-sort-keys";
import { buildAcraWhere } from "@/server/acra/build-acra-where";
import { readAcraPageRows } from "@/server/acra/read-acra-page-rows";

// The ACRA register rows for a CSV, with the page's search (name contains, or UEN prefix) and order (by name when there is none), at most
// ACRA_EXPORT_CAP rows. An empty register gives a header-only file. The export is audited (no values).
export async function exportAcraEntities(ctx: Ctx, input: unknown) {
  const { query, sort } = parseOrThrow(acraExportSchema, input);
  await requirePermission(ctx, "acra", "read");
  const allowed = sort && (ACRA_SORT_KEYS as readonly string[]).includes(sort.key) ? sort : undefined;
  const found = await readAcraPageRows(ctx, buildAcraWhere(query), allowed, 0, ACRA_EXPORT_CAP + 1);
  const truncated = found.length > ACRA_EXPORT_CAP;
  const rows = found.slice(0, ACRA_EXPORT_CAP);
  return getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "ACRA_EXPORTED",
      resource: "acra",
      summary: "Exported " + rows.length + " ACRA records as CSV",
      after: { rows: rows.length, truncated, filtered: query !== "" },
    });
    return { rows, truncated };
  });
}
