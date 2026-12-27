import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { assertFieldsFit } from "../library/assert-fields-fit";
import { assertMayBeSigned } from "../library/assert-may-be-signed";
import { lockPartial } from "../lock-partial";
import { requirePersonWriter } from "../require-person-writer";
import { requireVersionUnchanged } from "../require-version-unchanged";
import { getPartialVersion } from "./get-partial-version";
import { partialRestoreProblem } from "./partial-restore-problem";
import { writePartialVersion } from "./write-partial-version";

// Publishes an older version of a section again, as a new version; every template that uses the section follows. The reference name
// stays as it is now, because templates find the section by it. An unpublished draft is kept.
export async function restorePartialVersion(ctx: Ctx, input: { partialId: string; version: number; seenVersion?: number }): Promise<{ version: number }> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "update");
  const old = await getPartialVersion(ctx, input.partialId, input.version);
  const problem = await partialRestoreProblem(old);
  if (problem) throw new ValidationError(problem);
  return getScopedDb(ctx).$transaction(async (tx) => {
    await lockPartial(tx, ctx.workspaceId, input.partialId);
    const before = await tx.templatePartial.findFirst({ where: { id: input.partialId, deletedAt: null } });
    if (!before) throw new NotFoundError("Section not found.");
    requireVersionUnchanged(input.seenVersion, before.version, "section");
    if (old.version === before.version) throw new ValidationError("This is already the current version.");
    if (isTiptapNode(old.contentJson)) {
      await assertMayBeSigned(tx, { id: before.id, category: old.category, doc: old.contentJson }, () => "Version " + old.version + " has a signature block, which nobody could sign in a scope of work, so it can't be restored. Copy the words you need from it into the section instead.");
    }
    await assertFieldsFit(tx, { name: before.name, doc: old.contentJson });
    const after = await tx.templatePartial.update({
      where: { id: before.id },
      data: {
        displayName: old.displayName,
        header: old.header,
        description: old.description,
        category: old.category,
        content: old.content,
        contentJson: toInputJson(old.contentJson),
        placeholders: toInputJson(old.placeholders),
        settings: old.settings === null ? Prisma.DbNull : toInputJson(old.settings),
        version: { increment: 1 },
      },
    });
    await writePartialVersion(tx, ctx, { before, after, reason: "restored", restoredFrom: old.version });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_VERSION_RESTORED",
      resource: "partials",
      resourceId: after.id,
      summary: "Restored version " + old.version + " of section " + after.name,
      before: { version: before.version },
      after: { version: after.version, restoredFrom: old.version },
    });
    return { version: after.version };
  });
}
