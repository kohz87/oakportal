import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import type { RecordDeleteKind } from "@/server/intake/appliers/record-delete-kinds";

export interface DeleteRecordTarget {
  label: string;
  companyId: string | null;
}

// The live record a delete proposal points at, looked up now: its label for the inbox, and the company it belongs to. A record that
// is gone or already in the bin is refused here, so the proposal never names one.
export async function loadDeleteRecord(ctx: Ctx, kind: RecordDeleteKind, id: string): Promise<DeleteRecordTarget> {
  const scoped = getScopedDb(ctx);
  if (kind === "company") {
    const row = await scoped.company.findFirst({ where: { id, deletedAt: null }, select: { name: true } });
    if (row) return { label: row.name, companyId: id };
  } else if (kind === "vault") {
    const row = await scoped.document.findFirst({ where: { id, deletedAt: null }, select: { fileName: true, companyId: true } });
    if (row) return { label: row.fileName, companyId: row.companyId };
  } else if (kind === "template") {
    const row = await scoped.documentTemplate.findFirst({ where: { id, deletedAt: null }, select: { name: true } });
    if (row) return { label: row.name, companyId: null };
  } else {
    const row = await scoped.templatePartial.findFirst({ where: { id, deletedAt: null }, select: { name: true, displayName: true } });
    if (row) return { label: row.displayName ?? row.name, companyId: null };
  }
  throw new NotFoundError("That record was not found, or it is already in the recycle bin.");
}
