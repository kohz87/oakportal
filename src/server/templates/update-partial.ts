import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { prepareTemplateWrite } from "./prepare-template-write";
import { requirePersonWriter } from "./require-person-writer";
import { partialInputSchema } from "./schemas";
import { templatesUsingPartial } from "./templates-using-partial";
import { uniquePartialNameError } from "./unique-partial-name";

// Saves a partial; an empty one is refused, so a blank draft cannot replace live wording. The version goes up by one. Templates pick the new wording up on their next render.
// A partial used by a template cannot be renamed, because the template's {{> name}} would break.
export async function updatePartial(ctx: Ctx, id: string, input: unknown) {
  const data = parseOrThrow(partialInputSchema, input);
  requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "update");
  const current = await getScopedDb(ctx).templatePartial.findFirst({ where: { id, deletedAt: null }, select: { name: true } });
  if (!current) throw new NotFoundError("Partial not found.");
  if (data.name !== current.name) {
    const users = await templatesUsingPartial(ctx, current.name);
    if (users.length > 0) {
      throw new ConflictError(
        "This partial is used in " + users.length + (users.length === 1 ? " template" : " templates") + ". Remove it from those templates before renaming it.",
      );
    }
  }
  try {
    const row = await getScopedDb(ctx).$transaction(async (tx) => {
      const existing = await tx.templatePartial.findFirst({ where: { id, deletedAt: null } });
      if (!existing) throw new NotFoundError("Partial not found.");
      // A publish that sends no wording publishes the draft the editor showed, else keeps the published wording.
      const draft = await tx.templatePartialDraft.findFirst({ where: { partialId: id }, select: { contentJson: true } });
      const doc = data.contentJson ?? ([draft?.contentJson, existing.contentJson] as unknown[]).find(isTiptapNode) ?? EMPTY_TEMPLATE_DOC;
      const prepared = prepareTemplateWrite(doc);
      // Nothing is written yet, so a refusal leaves the version, the wording and the saved draft as they were.
      if (isBlankHtml(prepared.content)) {
        throw new ValidationError("This partial is empty. Add wording, or discard the draft to keep the published version.");
      }
      const updated = await tx.templatePartial.update({
        where: { id },
        data: {
          name: data.name,
          displayName: data.displayName,
          description: data.description,
          category: data.category,
          content: prepared.content,
          contentJson: prepared.contentJson,
          placeholders: prepared.placeholders,
          version: { increment: 1 },
        },
      });
      // Publishing replaces the published wording, so the unpublished draft has done its job.
      await tx.templatePartialDraft.deleteMany({ where: { partialId: id } });
      await writeAudit(tx, ctx, {
        action: "PARTIAL_UPDATED",
        resource: "partials",
        resourceId: id,
        summary: "Saved partial " + updated.name,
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
