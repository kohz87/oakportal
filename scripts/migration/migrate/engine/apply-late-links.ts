import type { LateLink, MigrationContext } from "../context/types";
import { delegateFor } from "./delegate-for";
import { resolveParent } from "./resolve-parent";

// Sets the parent links that could not be set when their row was written. A link whose parent is copied now is written; one
// whose parent is still missing stays pending, or, when final, is left empty with a warning that names the table and field.
export async function applyLateLinks(ctx: MigrationContext, module: string, when: (link: LateLink) => boolean, final: boolean): Promise<void> {
  const pending = ctx.lateLinks.filter(when);
  ctx.lateLinks = ctx.lateLinks.filter((link) => !when(link));
  for (const link of pending) {
    const parent = await resolveParent(ctx, link.parentModel, link.sourceParentId);
    if (parent.kind === "found") {
      if (!ctx.dryRun) await delegateFor(ctx, link.model).update({ where: { id: link.targetId }, data: { [link.field]: parent.id } });
    } else if (parent.kind === "missing") {
      if (final) ctx.warnings.push({ module, table: link.model, sourceId: link.targetId, message: link.field + ": the row it points to was not carried over; left empty" });
      else ctx.lateLinks.push(link);
    }
  }
}
