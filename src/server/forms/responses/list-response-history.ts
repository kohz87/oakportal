import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { maskAuditRow } from "@/server/audit-log/mask-audit-row";
import { submissionRefSchema } from "../schemas";

// The audit entries of one response, newest first (at most 50), for its History card. A deleted response keeps its history, so deletedAt
// is not checked. Who is the person's name, or "A respondent" when the public link made the entry.
export async function listResponseHistory(ctx: Ctx, input: unknown): Promise<{ at: Date; who: string; summary: string }[]> {
  const data = parseOrThrow(submissionRefSchema, input);
  await requirePermission(ctx, "forms", "read");
  const db = getScopedDb(ctx);
  const submission = await db.formSubmission.findFirst({
    where: { id: data.submissionId, formId: data.formId },
    select: { id: true },
  });
  if (!submission) throw new NotFoundError("Response not found");
  const rows = await db.auditLog.findMany({
    where: { resource: "forms", resourceId: submission.id },
    orderBy: { at: "desc" },
    take: 50,
    select: { at: true, actorName: true, channel: true, summary: true },
  });
  return rows.map((row) => {
    const masked = maskAuditRow({ at: row.at, summary: row.summary, actorName: row.actorName, channel: row.channel });
    return { at: masked.at, who: row.channel === "CLIENT_LINK" ? "A respondent" : masked.actorName, summary: masked.summary };
  });
}
