import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { updateCompanyNoteSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Changes a note tab's title, content or order.
export async function updateCompanyNote(ctx: Ctx, input: unknown) {
  const { companyId, noteId, ...patch } = parseOrThrow(updateCompanyNoteSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    const before = await tx.noteTab.findFirst({ where: { id: noteId, companyId } });
    if (!before) throw new NotFoundError("Note not found.");
    const after = await tx.noteTab.update({ where: { id: noteId }, data: patch });
    await writeAudit(tx, ctx, {
      action: "COMPANY_NOTE_UPDATED",
      resource: "companies",
      resourceId: companyId,
      summary: "Updated note tab " + after.title,
      before: auditJson({ title: before.title, order: before.order }),
      after: auditJson({ title: after.title, order: after.order }),
    });
    return toPlain(after);
  });
}
