import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { generatedBlockedReason } from "../_lib/generated-blocked-reason";
import type { PickerDocument } from "../_lib/picker-types";

type GeneratedRow = Awaited<ReturnType<typeof listGeneratedDocuments>>[number];

// Generated documents as rows of the step 1 picker. A company that has been deleted is not linked (its ID is dropped), and a document that is
// not finalised says why it cannot be added yet.
export async function toGeneratedPickerDocuments(ctx: Ctx, rows: GeneratedRow[]): Promise<PickerDocument[]> {
  const companyIds = [...new Set(rows.flatMap((row) => (row.companyId ? [row.companyId] : [])))];
  const live = companyIds.length === 0 ? [] : await getScopedDb(ctx).company.findMany({ where: { id: { in: companyIds }, deletedAt: null }, select: { id: true } });
  const liveIds = new Set(live.map((company) => company.id));
  return rows.map((row) => ({
    id: row.id,
    name: row.title,
    companyId: row.companyId && liveIds.has(row.companyId) ? row.companyId : null,
    companyName: row.companyName || null,
    detail: humanizeEnum(row.status),
    blockedReason: generatedBlockedReason(row.status),
  }));
}
