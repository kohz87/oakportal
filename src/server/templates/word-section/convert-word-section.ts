import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMayBeSigned } from "../library/assert-may-be-signed";
import { lockPartial } from "../lock-partial";
import { requirePersonWriter } from "../require-person-writer";
import { requireVersionUnchanged } from "../require-version-unchanged";
import { partialInputSchema } from "../schemas";
import { writePartialVersion } from "../versions/write-partial-version";
import { findScopeSectionIds } from "./find-scope-section-ids";
import { readWordSection } from "./read-word-section";

const inputSchema = z.object({ sectionId: z.string().min(1).max(64), seenVersion: z.number().int() });

// Keeps a section that is still a Word file from Oakcloud as text of Oakportal: a new version, with the Word one before it in its history, where it can be restored. Nothing changes when
// something of the file would be lost. Its name, kind, heading and start settings stay as they are. An unpublished draft stays, and so does the file. changes: what prints otherwise than in Word.
export async function convertWordSection(ctx: Ctx, input: unknown): Promise<{ id: string; version: number; changes: string[] }> {
  const { sectionId, seenVersion } = parseOrThrow(inputSchema, input);
  requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "update");
  const db = getScopedDb(ctx);
  const [isScope, read] = await Promise.all([findScopeSectionIds(ctx, [sectionId]), db.templatePartial.findFirst({ where: { id: sectionId, deletedAt: null } })]);
  if (!read) throw new NotFoundError("Section not found.");
  requireVersionUnchanged(seenVersion, read.version, "section");
  if (!isOakDocTemplate(read.contentJson)) throw new ValidationError("This section is in Oakportal's format already.");
  const section = await readWordSection(read, isScope.size > 0);
  if ("problem" in section) throw new ValidationError(section.problem);
  // What any other save of a section has to pass.
  const { contentJson: doc = EMPTY_TEMPLATE_DOC } = parseOrThrow(partialInputSchema.pick({ category: true, contentJson: true }), { category: read.category, contentJson: section.contentJson });
  return db.$transaction(async (tx) => {
    await lockPartial(tx, ctx.workspaceId, sectionId);
    const before = await tx.templatePartial.findFirst({ where: { id: sectionId, deletedAt: null } });
    if (!before) throw new NotFoundError("Section not found.");
    requireVersionUnchanged(read.version, before.version, "section");
    await assertMayBeSigned(tx, { id: sectionId, category: before.category, doc });
    const after = await tx.templatePartial.update({
      where: { id: sectionId },
      data: { content: section.content, contentJson: section.contentJson, placeholders: toInputJson(section.placeholders), version: { increment: 1 } },
    });
    await writePartialVersion(tx, ctx, { before, after, reason: "converted" });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_CONVERTED",
      resource: "partials",
      resourceId: sectionId,
      summary: "Converted section " + (after.displayName ?? after.name) + " from its Word file",
      before: { version: before.version },
      after: { version: after.version, changed: section.changes.length },
    });
    return { id: sectionId, version: after.version, changes: section.changes };
  });
}
