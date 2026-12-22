import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { requirePersonWriter } from "./require-person-writer";
import { liveTemplatesUsingPartial } from "./live-templates-using-partial";
import { scopeUsersMessage } from "./scope-users-message";
import { templateUsersMessage } from "./template-users-message";

// Archives a partial. Its reference name stays reserved, so an archived partial cannot be recreated under it.
export async function archivePartial(ctx: Ctx, id: string): Promise<WriteResult<{ id: string }>> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "delete");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const existing = await tx.templatePartial.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundError("Partial not found.");
    // A service variant keeps a plain id for its scope of work, so the check is here.
    const users = await tx.serviceVariant.findMany({ where: { sowPartialId: id, deletedAt: null }, select: { name: true }, orderBy: { name: "asc" } });
    if (users.length > 0) {
      throw new ConflictError(scopeUsersMessage(users.map((v) => v.name)));
    }
    // Archived partials are not expanded, so a live template that still references this one would print "[missing partial: ...]".
    const templates = await liveTemplatesUsingPartial(tx, existing.name);
    if (templates.length > 0) throw new ConflictError(templateUsersMessage(templates.map((template) => template.name)));
    await tx.templatePartial.update({ where: { id }, data: { deletedAt: new Date() } });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_ARCHIVED",
      resource: "partials",
      resourceId: id,
      summary: "Archived partial " + existing.name,
    });
  });
  return { kind: "done", value: { id } };
}
