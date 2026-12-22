import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface RecentResponse {
  id: string;
  // The respondent's name with any ID number masked, or a plain fallback.
  label: string;
  submittedAt: string;
}

// The latest responses to a form, for the "Test on a recent response" picker. Reads only.
export async function listRecentResponses(ctx: Ctx, formId: string, limit = 10): Promise<RecentResponse[]> {
  await requirePermission(ctx, "automations", "read");
  await requirePermission(ctx, "forms", "read");
  const rows = await getScopedDb(ctx).formSubmission.findMany({
    where: { formId, deletedAt: null },
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
    take: limit,
    select: { id: true, respondentName: true, submittedAt: true },
  });
  return rows.map((row) => ({
    id: row.id,
    label: row.respondentName ? maskIdText(row.respondentName) : "No name given",
    submittedAt: row.submittedAt.toISOString(),
  }));
}
