import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { comparableValue } from "./comparable-value";
import { identityFingerprint } from "./identity-fingerprint";
import { recordDuplicateDecisionSchema } from "./schemas";

// Records that two contacts are (or are not) the same. The pair is stored in id order, so each pair has one row.
export async function recordDuplicateDecision(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "update");
  const data = parseOrThrow(recordDuplicateDecisionSchema, input);
  const userId = ctx.userId;
  if (!userId) throw new PermissionError("Sign in to record a duplicate decision.");
  const [leftContactId, rightContactId] = [data.leftContactId, data.rightContactId].sort();
  return getScopedDb(ctx).$transaction(async (tx) => {
    const rows = await tx.contact.findMany({
      where: { id: { in: [leftContactId, rightContactId] }, deletedAt: null },
      select: { id: true, canonicalName: true, idNumberHash: true },
    });
    if (rows.length !== 2) throw new NotFoundError("One of the contacts was not found.");
    const details = await tx.contactDetail.findMany({
      where: { contactId: { in: [leftContactId, rightContactId] }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
      select: { contactId: true, detailType: true, value: true },
    });
    const fingerprintFor = (contactId: string): string => {
      const row = rows.find((r) => r.id === contactId);
      const values = details
        .filter((d) => d.contactId === contactId)
        .map((d) => comparableValue(d.detailType, d.value));
      return identityFingerprint(row?.canonicalName ?? null, row?.idNumberHash ?? null, values);
    };
    const values = {
      decision: data.decision,
      reason: data.reason,
      decidedById: userId,
      leftFingerprint: fingerprintFor(leftContactId),
      rightFingerprint: fingerprintFor(rightContactId),
    };
    const existing = await tx.contactDuplicateDecision.findFirst({ where: { leftContactId, rightContactId } });
    const saved = existing
      ? await tx.contactDuplicateDecision.update({ where: { id: existing.id }, data: values })
      : await tx.contactDuplicateDecision.create({
          data: { workspaceId: ctx.workspaceId, leftContactId, rightContactId, ...values },
        });
    await writeAudit(tx, ctx, {
      action: "DUPLICATE_DECISION_RECORDED",
      resource: "contacts",
      resourceId: leftContactId,
      summary: "Recorded duplicate decision: " + data.decision.toLowerCase().replace("_", " "),
      after: { leftContactId, rightContactId, decision: data.decision },
    });
    return {
      id: saved.id,
      leftContactId,
      rightContactId,
      decision: saved.decision,
      reason: saved.reason,
      updatedAt: saved.updatedAt,
    };
  });
}
