import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { SentrowebMatch } from "@/lib/screening/sentroweb-match";
import { listLiveReportIds } from "@/server/screening/list-live-report-ids";
import { getContactSchema } from "../schemas";

// Every screening result of one contact, the newest check first, with the names of who recorded it and who decided on it, and what Sentroweb found when it came from a check there.
export async function listContactScreenings(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "read");
  const { contactId } = parseOrThrow(getContactSchema, input);
  const db = getScopedDb(ctx);
  const rows = await db.contactScreening.findMany({ where: { contactId }, orderBy: [{ checkedOn: "desc" }, { createdAt: "desc" }] });
  const names = await loadUserNames(ctx, rows.flatMap(({ createdById, decidedById }) => (decidedById ? [createdById, decidedById] : [createdById])));
  const checks = new Map((await db.screeningCheck.findMany({ where: { screeningId: { in: rows.map(({ id }) => id) } }, select: { screeningId: true, documentId: true, matches: true, matchCount: true } })).map((one) => [one.screeningId, one]));
  const reports = await listLiveReportIds(ctx, [...checks.values()].map(({ documentId }) => documentId));
  const foundBy = (id: string) => {
    const check = checks.get(id);
    return check ? { reportId: check.documentId && reports.has(check.documentId) ? check.documentId : null, matchCount: check.matchCount, matches: check.matches as SentrowebMatch[] } : null;
  };
  return rows.map(({ id, outcome, checkedOn, createdAt, note, decision, decisionNote, createdById, decidedById }) => ({
    id,
    outcome,
    checkedOn: checkedOn.toISOString().slice(0, 10),
    createdAt: createdAt.toISOString(),
    note,
    decision,
    decisionNote,
    createdBy: names.get(createdById) ?? null,
    decidedBy: decidedById ? (names.get(decidedById) ?? null) : null,
    sentroweb: foundBy(id),
  }));
}

export type ContactScreeningView = Awaited<ReturnType<typeof listContactScreenings>>[number];
