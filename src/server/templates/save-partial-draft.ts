import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { toInputJson } from "@/lib/db/to-input-json";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { prepareTemplateWrite } from "./prepare-template-write";
import { assertMayBeSigned } from "./library/assert-may-be-signed";
import { keptWording } from "./library/kept-wording";
import { lockPartial } from "./lock-partial";
import { requirePartialUnchanged, type PartialSeen } from "./require-partial-unchanged";
import { requirePersonWriter } from "./require-person-writer";
import { partialInputSchema } from "./schemas";

// Keeps an unpublished edit beside the published section (one draft per section; saving again replaces it).
// The published section, its version and the templates that use it do not change; generation reads only the published wording.
export async function savePartialDraft(ctx: Ctx, partialId: string, input: unknown, seen?: PartialSeen) {
  const data = parseOrThrow(partialInputSchema, input);
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await lockPartial(tx, ctx.workspaceId, partialId);
    const partial = await tx.templatePartial.findFirst({ where: { id: partialId, deletedAt: null }, select: { id: true, name: true, version: true, content: true, contentJson: true } });
    if (!partial) throw new NotFoundError("Section not found.");
    const existing = await tx.templatePartialDraft.findFirst({ where: { partialId: partial.id }, select: { id: true, contentJson: true, updatedAt: true } });
    requirePartialUnchanged(seen, { version: partial.version, draftUpdatedAt: existing?.updatedAt ?? null });
    // A save that sends no wording keeps the wording already there; it never empties the draft.
    const kept = ([existing?.contentJson, partial.contentJson] as unknown[]).find(isTiptapNode);
    const doc = data.contentJson ?? keptWording(existing, partial);
    await assertMayBeSigned(tx, { id: partial.id, category: data.category, doc });
    const fields = {
      name: data.name,
      displayName: data.displayName,
      header: data.header,
      description: data.description,
      category: data.category,
      // Written out in full: an empty one in a draft means that the draft does not change them.
      settings: data.settings && toInputJson(readSectionSettings(data.settings, data.category)),
      contentJson: prepareTemplateWrite(doc, undefined, kept).contentJson,
      savedById: userId,
    };
    const row = existing
      ? await tx.templatePartialDraft.update({ where: { id: existing.id }, data: fields })
      : await tx.templatePartialDraft.create({ data: { ...fields, workspaceId: ctx.workspaceId, partialId: partial.id } });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_DRAFT_SAVED",
      resource: "partials",
      resourceId: partial.id,
      summary: "Saved a draft of section " + partial.name,
      after: { publishedVersion: partial.version, draftName: row.name },
    });
    return row;
  });
}
