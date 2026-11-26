import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addCompanyNoteSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Adds a note tab to a live company. New notes go to the end of the tab order.
export async function addCompanyNote(ctx: Ctx, input: unknown) {
  const { companyId, title, content } = parseOrThrow(addCompanyNoteSchema, input);
  await requirePermission(ctx, "companies", "create");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const order = await tx.noteTab.count({ where: { companyId } });
    const row = await tx.noteTab.create({
      data: { title: title ?? "General", content: content ?? null, order, companyId, workspaceId: ctx.workspaceId },
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_NOTE_ADDED",
      resource: "companies",
      resourceId: companyId,
      summary: "Added note tab " + row.title,
      after: auditJson({ id: row.id, title: row.title, order: row.order }),
    });
    return toPlain(row);
  });
}
