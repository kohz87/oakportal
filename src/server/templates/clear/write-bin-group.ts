import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import type { ClearFacts, RecordIds } from "@/lib/templates/clear/clear-types";
import type { BIN_GROUP_ACTIONS, BinGroupRecord } from "./bin-group-schema";
import { recordsText } from "@/lib/templates/clear/records-text";
import { setDeletedAt } from "./set-deleted-at";

export type MovedToBin = { groupId: string; templates: number; sections: number };

// Moves checked records to the recycle bin under the caller's locks: one time for all, an audit entry for each (the bin reads who did it from there), and one for the lot, which is what
// Undo and the bin's group go by.
export async function writeBinGroup(tx: ScopedTx, ctx: Ctx, facts: ClearFacts, ids: RecordIds, action: (typeof BIN_GROUP_ACTIONS)[number]): Promise<MovedToBin> {
  const deletedAt = new Date();
  const templates = await setDeletedAt(tx, ctx.workspaceId, "templateIds", ids.templateIds, null, deletedAt);
  const sections = await setDeletedAt(tx, ctx.workspaceId, "sectionIds", ids.sectionIds, null, deletedAt);
  if (templates.length !== ids.templateIds.length || sections.length !== ids.sectionIds.length) throw new ConflictError("Something here changed while you were looking. Check it again.");
  const nameOf = new Map([...facts.templates, ...facts.sections].map((one) => [one.id, one.name]));
  for (const id of templates) await writeAudit(tx, ctx, { action: "TEMPLATE_ARCHIVED", resource: "templates", resourceId: id, summary: "Moved template " + nameOf.get(id) + " to the recycle bin" });
  for (const id of sections) await writeAudit(tx, ctx, { action: "PARTIAL_ARCHIVED", resource: "partials", resourceId: id, summary: "Moved section " + nameOf.get(id) + " to the recycle bin" });
  const groupId = newId();
  const kept = action === "TEMPLATES_CLEARED" ? ", keeping " + recordsText(facts.templates.length - templates.length, facts.sections.length - sections.length) : "";
  await writeAudit(tx, ctx, {
    action,
    resource: "bin",
    resourceId: groupId,
    summary: "Moved " + recordsText(templates.length, sections.length) + " to the recycle bin" + kept,
    after: { templateIds: templates, sectionIds: sections, deletedAt: deletedAt.toISOString() } satisfies BinGroupRecord,
  });
  return { groupId, templates: templates.length, sections: sections.length };
}
