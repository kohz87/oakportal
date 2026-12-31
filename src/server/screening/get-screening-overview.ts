import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { SentrowebMatch } from "@/lib/screening/sentroweb-match";
import { listScreeningStatuses } from "@/server/contacts/screening/list-screening-statuses";
import type { ScreeningStatus } from "@/server/contacts/screening/screening-status";
import { standingResult } from "@/server/contacts/screening/standing-result";
import { checkState, type CheckState } from "./check-state";
import { listLiveReportIds } from "./list-live-report-ids";
import { withRuns } from "./with-runs";

export interface SubjectView extends CheckState {
  status: ScreeningStatus;
  checkedOn: string | null;
  /** The filed report of the result that counts, when this person can open it. */
  reportId: string | null;
  matchCount: number;
}

/** How the company itself stands is on its own row (updateCompanyScreening). */
export interface CompanySubjectView extends Omit<SubjectView, "status" | "checkedOn"> {
  /** The company's own possible match nobody has decided on. */
  open: { checkId: string; matches: SentrowebMatch[] } | null;
}

export interface ScreeningOverview {
  /** The run under way that was started from this company. */
  run: { total: number; done: number } | null;
  company: CompanySubjectView;
  /** By contact id, live contacts only; null for whoever can't see contacts. */
  contacts: Map<string, SubjectView> | null;
}

// Everything the Screening tab of a company shows: how the company and each of these contacts stand, their reports, and a check that is under way or gave no result.
export async function getScreeningOverview(ctx: Ctx, companyId: string, contactIds: readonly string[]): Promise<ScreeningOverview> {
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const standings = (await hasPermission(ctx, "contacts", "read")) ? await listScreeningStatuses(ctx, contactIds) : null;
  const liveIds = [...(standings?.keys() ?? [])];
  const [run, own, newest, standing] = await Promise.all([
    db.screeningRun.findFirst({ where: { activeKey: "company:" + companyId }, select: { id: true } }),
    db.screeningCheck.findMany({ where: { companyId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    db.screeningCheck.findMany({ where: { contactId: { in: liveIds } }, distinct: ["contactId"], orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    db.screeningCheck.findMany({ where: { screeningId: { in: [...(standings?.values() ?? [])].flatMap(({ standingId }) => standingId ?? []) } }, select: { contactId: true, documentId: true, matchCount: true } }),
  ]);
  const names = run && (await db.screeningCheck.findMany({ where: { runId: run.id }, select: { status: true } }));
  const latest = await withRuns(ctx, [...own.slice(0, 1), ...newest]);
  const results = own.flatMap((one) =>
    one.checkedAt && (one.status === "CLEAR" || one.status === "POSSIBLE_MATCH") ? [{ ...one, outcome: one.status, checkedOn: singaporeDayKey(one.checkedAt), createdAt: one.checkedAt.toISOString() }] : [],
  );
  const counts = standingResult(results);
  const reports = await listLiveReportIds(ctx, [counts?.documentId ?? null, ...standing.map(({ documentId }) => documentId)]);
  const reportOf = (id: string | null | undefined) => (id && reports.has(id) ? id : null);
  const company: CompanySubjectView = {
    reportId: reportOf(counts?.documentId),
    matchCount: counts?.matchCount ?? 0,
    ...checkState(latest.find((one) => one.companyId === companyId), results[0]?.createdAt ?? null),
    open: counts?.outcome === "POSSIBLE_MATCH" && counts.decision === null ? { checkId: counts.id, matches: counts.matches as SentrowebMatch[] } : null,
  };
  const contacts = standings && new Map([...standings].map(([id, { status, checkedOn, recordedAt }]): [string, SubjectView] => {
    const check = standing.find(({ contactId }) => contactId === id);
    return [id, { status, checkedOn, reportId: reportOf(check?.documentId), matchCount: check?.matchCount ?? 0, ...checkState(latest.find(({ contactId }) => contactId === id), recordedAt) }];
  }));
  return { run: names && { total: names.length, done: names.filter(({ status }) => status !== "NOT_RUN").length }, company, contacts };
}
