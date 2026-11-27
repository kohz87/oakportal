import type { LateLink, MigrationContext } from "../context/types";
import { delegateFor } from "./delegate-for";
import { errorCode } from "./error-code";
import { resolveParent } from "./resolve-parent";

// Sets the parent links that could not be set when their row was written (a re-run never clears them first). A link whose
// parent is copied now is written; one whose parent is still missing stays pending, or, when final, is reported: a new row's link
// stays empty, and an existing row keeps the link it had. A preview resolves the same links and writes nothing. One failed
// update is a warning, not a stop.
export async function applyLateLinks(ctx: MigrationContext, module: string, when: (link: LateLink) => boolean, final: boolean): Promise<void> {
  const pending = ctx.lateLinks.filter(when);
  ctx.lateLinks = ctx.lateLinks.filter((link) => !when(link));
  const warn = (link: LateLink, message: string): void => {
    ctx.warnings.push({ module, table: link.model, sourceId: link.sourceId, message: link.field + ": " + message });
  };
  for (const link of pending) {
    const parent = await resolveParent(ctx, link.parentModel, link.sourceParentId);
    if (parent.kind === "found") {
      if (ctx.dryRun) continue;
      try {
        await delegateFor(ctx, link.model).update({ where: { id: link.targetId }, data: { [link.field]: parent.id } });
      } catch (err) {
        warn(link, "the link could not be set (" + errorCode(err) + ")");
      }
    } else if (parent.kind === "missing") {
      if (final) warn(link, "the row it points to was not carried over; link not set");
      else ctx.lateLinks.push(link);
    } else {
      warn(link, "the row it points to is outside this import; link not set");
    }
  }
}
