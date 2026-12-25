import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { lockTemplate } from "../lock-template";
import { requirePersonWriter } from "../require-person-writer";
import { requireVersionUnchanged } from "../require-version-unchanged";
import { writeTemplateVersion } from "../versions/write-template-version";
import { findOlderConversions } from "./find-older-conversions";

const INPUT = z.object({ templateId: z.string().min(1).max(64), seenVersion: z.int().min(1) });

// Notes that somebody has corrected by hand what an older converter had not carried over, as the next version of the template, so the note about it goes. Its text is not touched. Only for one whose
// text was saved since. Needs templates:update, from a person only.
export async function closeOlderConversion(ctx: Ctx, input: unknown): Promise<{ version: number }> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const { templateId, seenVersion } = parseOrThrow(INPUT, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    await lockTemplate(tx, ctx.workspaceId, templateId);
    const before = await tx.documentTemplate.findFirst({ where: { id: templateId, deletedAt: null } });
    if (!before) throw new NotFoundError("Template not found.");
    requireVersionUnchanged(seenVersion, before.version, "template");
    if ((await findOlderConversions(ctx, { id: templateId })).get(templateId) !== "edited") throw new ValidationError("Correct the dates and capitals in the template and save it first.");
    const after = await tx.documentTemplate.update({ where: { id: templateId }, data: { version: { increment: 1 } } });
    await writeTemplateVersion(tx, ctx, { before, after, reason: "conversion_checked" });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_CONVERSION_CHECKED",
      resource: "templates",
      resourceId: templateId,
      summary: "Said that the dates and capitals of template " + before.name + " are corrected by hand",
      before: { version: before.version },
      after: { version: after.version },
    });
    return { version: after.version };
  });
}
