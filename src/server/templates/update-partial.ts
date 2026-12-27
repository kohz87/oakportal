import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { strayLinksProblem } from "@/lib/templates/gone/stray-links-problem";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { prepareTemplateWrite } from "./prepare-template-write";
import { assertFieldsFit } from "./library/assert-fields-fit";
import { assertMayBeSigned } from "./library/assert-may-be-signed";
import { keptWording } from "./library/kept-wording";
import { storedSettingsJson } from "./library/stored-settings-json";
import { lockPartial } from "./lock-partial";
import { requirePartialUnchanged, type PartialSeen } from "./require-partial-unchanged";
import { requirePersonWriter } from "./require-person-writer";
import { partialInputSchema } from "./schemas";
import { templatesUsingPartial } from "./templates-using-partial";
import { uniquePartialNameError } from "./unique-partial-name";
import { writePartialVersion } from "./versions/write-partial-version";

// Publishes a section of the library; an empty one is refused, so a blank draft cannot replace live wording. The version goes up by one and is kept in the history. Templates pick the new wording up on their next render.
// What a publish does not name (its wording, heading or start settings) comes from the draft, or else stays as it is published.
// A section used by a template cannot be renamed, because the template's {{> name}} would break.
export async function updatePartial(ctx: Ctx, id: string, input: unknown, seen?: PartialSeen) {
  const data = parseOrThrow(partialInputSchema, input);
  requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "update");
  try {
    const row = await getScopedDb(ctx).$transaction(async (tx) => {
      // Two saves at the same moment: the second waits here and then sees the first one's change.
      await lockPartial(tx, ctx.workspaceId, id);
      const existing = await tx.templatePartial.findFirst({ where: { id, deletedAt: null } });
      if (!existing) throw new NotFoundError("Section not found.");
      // A publish that sends no wording publishes the draft the editor showed, else keeps the published wording.
      const draft = await tx.templatePartialDraft.findFirst({ where: { partialId: id }, select: { contentJson: true, header: true, settings: true, updatedAt: true } });
      // A page opened before a colleague published or changed the draft must not overwrite it.
      requirePartialUnchanged(seen, { version: existing.version, draftUpdatedAt: draft?.updatedAt ?? null });
      // After the page check, so an out-of-date page is told that, not about a rename it never made.
      if (data.name !== existing.name) {
        const users = await templatesUsingPartial(ctx, existing.name);
        if (users.length > 0) {
          throw new ConflictError(
            "This section is used in " + users.length + (users.length === 1 ? " template" : " templates") + ". Remove it from those templates before renaming it.",
          );
        }
      }
      const kept = ([draft?.contentJson, existing.contentJson] as unknown[]).find(isTiptapNode);
      const doc = data.contentJson ?? keptWording(draft, existing);
      const stray = strayLinksProblem(doc);
      if (stray) throw new ValidationError(stray);
      await assertMayBeSigned(tx, { id, category: data.category, doc });
      const prepared = prepareTemplateWrite(doc, undefined, kept);
      await assertFieldsFit(tx, { name: existing.name, doc: prepared.contentJson });
      // Nothing is written yet, so a refusal leaves the version, the wording and the saved draft as they were.
      if (isBlankHtml(prepared.content)) {
        throw new ValidationError("This section is empty. Add wording, or discard the draft to keep the published version.");
      }
      const updated = await tx.templatePartial.update({
        where: { id },
        data: {
          name: data.name,
          displayName: data.displayName,
          header: (data.header ?? draft?.header ?? existing.header) || null,
          description: data.description,
          category: data.category,
          settings: storedSettingsJson(data.settings ?? draft?.settings ?? existing.settings, data.category),
          content: prepared.content,
          contentJson: prepared.contentJson,
          placeholders: prepared.placeholders,
          version: { increment: 1 },
        },
      });
      // Publishing replaces the published wording, so the unpublished draft has done its job.
      await tx.templatePartialDraft.deleteMany({ where: { partialId: id } });
      await writePartialVersion(tx, ctx, { before: existing, after: updated, reason: "published" });
      await writeAudit(tx, ctx, {
        action: "PARTIAL_UPDATED",
        resource: "partials",
        resourceId: id,
        summary: "Published section " + updated.name,
        before: { name: existing.name, version: existing.version },
        after: { name: updated.name, version: updated.version },
      });
      return updated;
    });
    return { kind: "done", value: row } satisfies WriteResult<typeof row>;
  } catch (err) {
    return uniquePartialNameError(err);
  }
}
