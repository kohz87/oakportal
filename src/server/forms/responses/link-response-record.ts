import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { toInputJson } from "../to-input-json";
import { assertCanLinkResponse } from "./assert-can-link-response";
import { linkPendingIntake } from "./link-pending-intake";
import { linkResponseSchema, type LinkResponseInput } from "./link-response-schema";
import { loadLinkTargets } from "./load-link-targets";
import { loadResponseLinks } from "./load-response-links";
import { lockResponseLink, type ResponseLinks } from "./lock-response-link";
import { readRemovedLinks, type RemovedLinks } from "./read-removed-links";
import { responseLinkSummary } from "./response-link-summary";

type LockTx = Parameters<typeof lockResponseLink>[0];

const UNCHANGED = { changed: false, intakeLinked: false, intakeSkipped: false };

// Links a response to a company and/or a contact (NF13). It only sets the links: the stored answers are never copied, and no
// automation starts. A pending intake item is linked too when the person may approve intake (removing a link leaves intake alone,
// so the removed record is remembered and no longer shown from that item).
// Needs forms:update, and read on the record chosen. Setting a link to what it already is changes nothing and writes no audit row.
export async function linkResponseRecord(
  ctx: Ctx,
  input: LinkResponseInput,
): Promise<{ changed: boolean; intakeLinked: boolean; intakeSkipped: boolean }> {
  const data = parseOrThrow(linkResponseSchema, input);
  assertCanLinkResponse(ctx);
  await requirePermission(ctx, "forms", "update");
  if (data.companyId) await requirePermission(ctx, "companies", "read");
  if (data.contactId) await requirePermission(ctx, "contacts", "read");
  const scoped = getScopedDb(ctx);
  const submission = await scoped.formSubmission.findFirst({ where: { id: data.submissionId, deletedAt: null }, select: { id: true } });
  if (!submission) throw new NotFoundError("Response not found");
  await loadLinkTargets(ctx, { companyId: data.companyId, contactId: data.contactId });
  // What the response would show without a link of its own.
  const bare = { id: submission.id, companyId: null, contactId: null, metadata: null };
  const fallback = (await loadResponseLinks(ctx, [bare])).get(submission.id) ?? bare;
  const changed = await scoped.$transaction(async (tx) => {
    // The scoped transaction is an extended client; the lock helper's Tx type is the raw one. Same runtime, so the cast is only typing.
    const stored = await lockResponseLink(tx as unknown as LockTx, ctx.workspaceId, submission.id);
    if (!stored) throw new NotFoundError("Response not found");
    const own: ResponseLinks = { companyId: stored.companyId, contactId: stored.contactId };
    const removedBefore = readRemovedLinks(stored.metadata);
    const removed = { ...removedBefore };
    for (const [kind, id] of [["company", data.companyId], ["contact", data.contactId]] as const) {
      if (id) delete removed[kind];
      else if (id === null && fallback[`${kind}Id`]) removed[kind] = fallback[`${kind}Id`]!;
    }
    const next: ResponseLinks = {
      companyId: data.companyId === undefined ? own.companyId : data.companyId,
      contactId: data.contactId === undefined ? own.contactId : data.contactId,
    };
    const marksChanged = removed.company !== removedBefore.company || removed.contact !== removedBefore.contact;
    if (next.companyId === own.companyId && next.contactId === own.contactId && !marksChanged) return false;
    const metadata: Record<string, unknown> = { ...asJsonRecord(stored.metadata), removedLinks: removed };
    if (!removed.company && !removed.contact) delete metadata.removedLinks;
    await tx.formSubmission.updateMany({
      where: { id: submission.id, workspaceId: ctx.workspaceId },
      data: { ...next, ...(marksChanged ? { metadata: toInputJson(metadata) } : {}) },
    });
    // The audit shows what the response showed before and shows now.
    const shown = (links: ResponseLinks, gone: RemovedLinks): ResponseLinks => ({
      companyId: links.companyId ?? (fallback.companyId === gone.company ? null : fallback.companyId),
      contactId: links.contactId ?? (fallback.contactId === gone.contact ? null : fallback.contactId),
    });
    const before = shown(own, removedBefore);
    const after = shown(next, removed);
    await writeAudit(tx, ctx, {
      action: "FORM_RESPONSE_LINKED",
      resource: "forms",
      resourceId: submission.id,
      summary: responseLinkSummary(before, after),
      before,
      after,
    });
    return true;
  });
  if (!changed) return UNCHANGED;
  // Only a new link reaches intake: removing one leaves the intake item as it is.
  const links = { companyId: data.companyId ?? undefined, contactId: data.contactId ?? undefined };
  if (links.companyId === undefined && links.contactId === undefined) return { ...UNCHANGED, changed: true };
  const intake = await linkPendingIntake(ctx, submission.id, links);
  return { changed: true, intakeLinked: intake === "linked", intakeSkipped: intake === "skipped" };
}
