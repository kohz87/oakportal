import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ACRA_EXPORT_CAP, acraExportSchema } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";

// The ACRA register rows for a CSV, by name, with the page's search applied (name contains, or UEN prefix), at most
// ACRA_EXPORT_CAP rows. An empty register gives a header-only file. The export is audited (no values).
export async function exportAcraEntities(ctx: Ctx, input: unknown) {
  const { query } = parseOrThrow(acraExportSchema, input);
  await requirePermission(ctx, "acra", "read");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const found = await tx.acraEntity.findMany({
      where: query
        ? { OR: [{ entityName: { contains: escapeLike(query), mode: "insensitive" } }, { uen: { startsWith: escapeLike(query.toUpperCase()) } }] }
        : {},
      orderBy: [{ entityName: "asc" }, { uen: "asc" }],
      take: ACRA_EXPORT_CAP + 1,
      select: {
        uen: true,
        entityName: true,
        entityType: true,
        entityStatus: true,
        registrationIncorporateDate: true,
        primarySsicCode: true,
        primarySsicDescription: true,
      },
    });
    const truncated = found.length > ACRA_EXPORT_CAP;
    const rows = found.slice(0, ACRA_EXPORT_CAP);
    await writeAudit(tx, ctx, {
      action: "ACRA_EXPORTED",
      resource: "acra",
      summary: "Exported " + rows.length + " ACRA records as CSV",
      after: { rows: rows.length, truncated, filtered: query !== "" },
    });
    return { rows, truncated };
  });
}
