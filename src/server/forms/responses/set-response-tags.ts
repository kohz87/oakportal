import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { lockSubmissionMeta } from "../lock-submission-meta";
import { normalizeResponseTags } from "./normalize-response-tags";
import { readResponseTags } from "./read-response-tags";
import { setTagsSchema } from "./response-schemas";

type LockTx = Parameters<typeof lockSubmissionMeta>[0];

// Replaces a response's tags (metadata.responseTags, deleted when empty). Forms update. Other metadata keys are kept; no audit row when
// the tags do not change.
export async function setResponseTags(ctx: Ctx, input: unknown): Promise<{ tags: string[] }> {
  const data = parseOrThrow(setTagsSchema, input);
  await requirePermission(ctx, "forms", "update");
  const tags = normalizeResponseTags(data.tags);
  const scoped = getScopedDb(ctx);
  const submission = await scoped.formSubmission.findFirst({
    where: { id: data.submissionId, formId: data.formId, deletedAt: null },
    select: { id: true },
  });
  if (!submission) throw new NotFoundError("Response not found");
  return scoped.$transaction(async (tx) => {
    let before: string[] = [];
    let changed = false;
    // The scoped transaction is an extended client; lockSubmissionMeta's Tx type is the raw one. Same runtime, so the cast is only typing.
    const stored = await lockSubmissionMeta(tx as unknown as LockTx, ctx.workspaceId, submission.id, (current) => {
      before = readResponseTags(current);
      changed = before.length !== tags.length || before.some((tag, index) => tag !== tags[index]);
      return { responseTags: tags.length > 0 ? tags : undefined };
    });
    if (stored === null) throw new NotFoundError("Response not found");
    if (changed) {
      await writeAudit(tx, ctx, {
        action: "FORM_RESPONSE_TAGS_SET",
        resource: "forms",
        resourceId: submission.id,
        summary: "Set the tags on a form response",
        before: { tags: before },
        after: { tags },
      });
    }
    return { tags };
  });
}
