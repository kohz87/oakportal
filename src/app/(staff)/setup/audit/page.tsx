import type { Metadata } from "next";
import { ActiveFilterChips, describeEmpty, PageHead, Stat, StatRow } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { AUDIT_EXPORT_LIMIT } from "@/server/audit-log/export-audit-log";
import { countAuditStats } from "@/server/audit-log/count-audit-stats";
import { countFailedSignIns } from "@/server/audit-log/count-failed-sign-ins";
import { listAuditLog } from "@/server/audit-log/list-audit-log";
import { singaporeDayStart } from "@/server/audit-log/singapore-day-start";
import { singaporeMonthStart } from "@/server/audit-log/singapore-month-start";
import { AuditDetailDrawer } from "./_components/AuditDetailDrawer";
import { AuditFilterBar } from "./_components/AuditFilterBar";
import { AuditPager } from "./_components/AuditPager";
import { AuditTable } from "./_components/AuditTable";
import { auditFilterItems } from "./_lib/audit-filter-items";
import { auditHref } from "./_lib/audit-href";
import { auditTileHref } from "./_lib/audit-tile-href";
import { AuditSourceChips } from "./_components/AuditSourceChips";
import { loadAuditDetail } from "./_lib/load-audit-detail";
import { readAuditSearch } from "./_lib/read-audit-search";
import { toAuditRowView } from "./_lib/to-audit-row-view";

export const metadata: Metadata = { title: "Audit logs · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Every change in the workspace, with who made it and through which channel. A row opens its detail drawer.
export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const filter = readAuditSearch(params);
  const entry = typeof params.entry === "string" ? params.entry : undefined;
  const ctx = await requireCtx();
  const now = new Date();
  const monthStart = singaporeMonthStart(now);
  const today = singaporeDayKey(now);
  const todayStart = singaporeDayStart(today);
  const [list, stats, failedSignIns, detail] = await Promise.all([
    listAuditLog(ctx, filter),
    countAuditStats(ctx, monthStart),
    countFailedSignIns(ctx, todayStart),
    entry ? loadAuditDetail(ctx, entry) : Promise.resolve(null),
  ]);
  const rows = list.rows.map((row) => toAuditRowView(row, filter));
  const filterItems = auditFilterItems(filter);
  // An empty page of a list that has entries is a page past the end, so it points back to page 1 with the filters kept.
  const pastEnd = list.total > 0;
  const empty = pastEnd
    ? { title: "No entries on this page", hint: "This page is past the last entry.", filtered: true, clearLabel: "Back to page 1" }
    : describeEmpty({
        noun: "audit entries",
        filters: filterItems.map((item) => item.label),
        firstRun: { title: "No audit entries yet", hint: "Changes made in the workspace show here." },
      });
  return (
    <>
      <PageHead
        title="Audit logs"
        subtitle="Every change, with who made it and through which channel"
      />
      {list.total > AUDIT_EXPORT_LIMIT ? (
        <p className="sub" role="note">
          The CSV export holds the newest {AUDIT_EXPORT_LIMIT.toLocaleString("en-SG")} of {list.total.toLocaleString("en-SG")} matching
          entries. Narrow the dates or filters to export the rest.
        </p>
      ) : null}
      <StatRow min={150}>
        <Stat label="Events this month" value={stats.total.toLocaleString("en-SG")} sub="All sources" href={auditTileHref({}, monthStart)} />
        <Stat label="Through MCP" value={stats.mcp} tone="violet" sub="Agent proposals and calls" href={auditTileHref({ channel: "MCP" }, monthStart)} />
        <Stat label="From client links" value={stats.clientLink} sub="Signing and forms" href={auditTileHref({ channel: "CLIENT_LINK" }, monthStart)} />
        <Stat label="Failed logins" value={failedSignIns} sub="Today, Singapore time" tone="red" href={auditTileHref({ action: "SIGN_IN_FAILED", to: today }, todayStart)} />
      </StatRow>
      <section className="card">
        <ActiveFilterChips items={filterItems} clearHref="/setup/audit" />
        <AuditTable
          rows={rows}
          empty={empty}
          emptyHref={pastEnd ? auditHref("/setup/audit", filter, { page: null, entry: null }) : "/setup/audit"}
          sort={{ current: filter.sort, baseHref: auditHref("/setup/audit", filter, { page: null, entry: null, sort: null, dir: null }), presorted: true }}
          toolbarLeft={
            <>
              <AuditSourceChips filter={filter} />
              <AuditFilterBar filter={filter} exportHref={auditHref("/setup/audit/export", filter, { page: null, entry: null })} />
            </>
          }
        />
        <AuditPager filter={filter} total={list.total} pageCount={list.pageCount} />
      </section>
      {detail ? <AuditDetailDrawer detail={detail} closeHref={auditHref("/setup/audit", filter, { entry: null })} /> : null}
    </>
  );
}
