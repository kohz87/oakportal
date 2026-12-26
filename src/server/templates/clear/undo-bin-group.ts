import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { restorePrintedSections } from "@/server/recycle-bin/restore-printed-sections";
import { BIN_GROUP_ACTIONS, binGroupRecordSchema } from "./bin-group-schema";
import { lockEverything } from "./lock-everything";
import { recordsText } from "@/lib/templates/clear/records-text";
import { binGroupSchema } from "./schemas";
import { setDeletedAt } from "./set-deleted-at";

export type UndoneBinGroup = { templates: number; sections: number; /** How many of the group are not brought back: restored, removed for good or deleted again since. */ others: number; /** What its templates and sections print and could not be brought back, by name; left out when there is none. */ missing?: string[] };

// Undo of a move to the recycle bin, at once or from the bin: everything of the group that is still there comes back as it was, on or off. A record that was restored since, or restored and
// deleted again, is no longer the group's and is left alone. A section that what comes back prints comes back too, whenever it went, and counts. Whoever moved the group may undo it; anybody else needs the bin's own permission. check: as for clearTemplates.
export async function undoBinGroup(ctx: Ctx, input: unknown, check?: (tx: ScopedTx) => Promise<void>): Promise<UndoneBinGroup> {
  const { groupId } = parseOrThrow(binGroupSchema, input);
  if (ctx.actor !== "person" || ctx.userId === null) throw new PermissionError("Only a signed-in person can restore items.");
  const entry = await getScopedDb(ctx).auditLog.findFirst({ where: { resource: "bin", resourceId: groupId, action: { in: [...BIN_GROUP_ACTIONS] } }, select: { actorId: true, after: true } });
  const group = binGroupRecordSchema.safeParse(entry?.after);
  if (!entry || !group.success) throw new NotFoundError("This group is not in the recycle bin.");
  if (entry.actorId !== ctx.userId) await requirePermission(ctx, "bin", "update");
  const { templateIds, sectionIds, deletedAt } = group.data;
  if (templateIds.length > 0) await requirePermission(ctx, "templates", "update");
  if (sectionIds.length > 0) await requirePermission(ctx, "partials", "update");
  return getScopedDb(ctx).$transaction(
    async (tx) => {
      await lockEverything(tx, ctx.workspaceId);
      await check?.(tx);
      const from = new Date(deletedAt);
      const templates = await setDeletedAt(tx, ctx.workspaceId, "templateIds", templateIds, from, null);
      const sections = await setDeletedAt(tx, ctx.workspaceId, "sectionIds", sectionIds, from, null);
      const back = templates.length + sections.length;
      if (back === 0) throw new ConflictError("Nothing of this group is in the recycle bin any more.");
      const names = [
        ...(await tx.documentTemplate.findMany({ where: { id: { in: templates } }, select: { id: true, name: true } })).map((one) => ({ ...one, action: "TEMPLATE_RESTORED", resource: "templates", what: "template " })),
        ...(await tx.templatePartial.findMany({ where: { id: { in: sections } }, select: { id: true, name: true, displayName: true } })).map((one) => ({ id: one.id, name: one.displayName ?? one.name, action: "PARTIAL_RESTORED", resource: "partials", what: "section " })),
      ];
      for (const { id, name, action, resource, what } of names) await writeAudit(tx, ctx, { action, resource, resourceId: id, summary: "Restored " + what + name });
      await writeAudit(tx, ctx, { action: "BIN_GROUP_RESTORED", resource: "bin", resourceId: groupId, summary: "Restored " + recordsText(templates.length, sections.length) + " together from the recycle bin", after: { templateIds: templates, sectionIds: sections } });
      const also = await restorePrintedSections(tx, ctx, { templateIds: templates, sectionIds: sections });
      return { templates: templates.length, sections: sections.length + also.sections.length, ...(also.missing.length > 0 ? { missing: also.missing } : {}), others: templateIds.length + sectionIds.length - back };
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}
