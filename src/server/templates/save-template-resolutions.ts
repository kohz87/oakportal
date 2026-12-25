import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { requirePermission } from "@/lib/permissions/require-permission";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import { readResolutionPreset } from "@/lib/templates/resolutions/read-resolution-preset";
import { resolutionListSchema } from "@/lib/templates/resolutions/resolution-list-schema";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { lockTemplate } from "./lock-template";
import { requirePersonWriter } from "./require-person-writer";
import { requireVersionUnchanged } from "./require-version-unchanged";
import { writeTemplateVersion } from "./versions/write-template-version";

const INPUT = z.object({
  templateId: z.string().min(1).max(64),
  // The version the page showed; the save is refused when someone else has saved since.
  seenVersion: z.int().min(1),
  list: resolutionListSchema,
});

// Saves the resolutions a template's documents start with, as the next version of the template; its text is not touched. They are kept the way Oakcloud wrote them
// ({subject, sections}). A clause that is added must be one of this workspace; one that was there and is deleted since may stay, and is told when a document is made.
// Needs templates:update, from a person only.
export async function saveTemplateResolutions(ctx: Ctx, input: unknown): Promise<{ version: number }> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const { templateId, seenVersion, list } = parseOrThrow(INPUT, input);
  if (list.items.some((item) => item.heading === "")) throw new ValidationError("Give each resolution a heading.");
  if (list.items.some((item) => item.kind === "CUSTOM" && item.body.trim() === "")) throw new ValidationError("Write the wording of each resolution of your own.");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await lockTemplate(tx, ctx.workspaceId, templateId);
    const template = await tx.documentTemplate.findFirst({ where: { id: templateId, deletedAt: null } });
    if (!template) throw new NotFoundError("Template not found.");
    requireVersionUnchanged(seenVersion, template.version, "template");
    if (!hasResolutionSlot(template.contentJson)) throw new ValidationError("This template has no section for resolutions.");
    const before = readResolutionPreset(template.resolutionPreset);
    const known = new Set(before?.items.flatMap((item) => (item.kind === "PARTIAL" ? [item.partialId] : [])));
    const added = [...new Set(list.items.flatMap((item) => (item.kind === "PARTIAL" && !known.has(item.partialId) ? [item.partialId] : [])))];
    if ((await tx.templatePartial.count({ where: { id: { in: added }, deletedAt: null } })) !== added.length) throw new ValidationError("One of the standard clauses is not there any more. Take it out and add another.");
    const subject = list.subject.trim();
    const empty = subject === "" && list.items.length === 0;
    const updated = await tx.documentTemplate.update({
      where: { id: template.id },
      data: { resolutionPreset: empty ? Prisma.DbNull : toInputJson({ subject, sections: list.items }), version: { increment: 1 } },
    });
    await writeTemplateVersion(tx, ctx, { before: template, after: updated, reason: "resolutions" });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_RESOLUTIONS_UPDATED",
      resource: "templates",
      resourceId: templateId,
      summary: "Changed the resolutions of " + template.name + " to " + countNoun(list.items.length, "item"),
      before: { version: template.version, headings: before?.items.map((item) => item.heading) ?? [] },
      after: { version: updated.version, headings: list.items.map((item) => item.heading) },
    });
    return { version: updated.version };
  });
}
