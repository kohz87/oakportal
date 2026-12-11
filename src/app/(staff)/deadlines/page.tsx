import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, PageHead } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { countOverdueDeadlines } from "@/server/deadlines/count-overdue-deadlines";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { loadCompanyChoices } from "../_shared/load-company-choices";
import { deadlineHref } from "./_lib/deadline-href";
import { readCompanyScope } from "../_shared/read-company-scope";
import { DEADLINE_VIEWS, parseDeadlineSearch, type RawSearch } from "./_lib/parse-deadline-search";
import { DeadlineActiveFilters } from "./_components/DeadlineActiveFilters";
import { DeadlineCheckChip } from "./_components/DeadlineCheckChip";
import { DeadlineDrawerBody } from "./_components/DeadlineDrawerBody";
import { DeadlineDrawerFrame } from "./_components/DeadlineDrawerFrame";
import { DeadlineFilingChips } from "./_components/DeadlineFilingChips";
import { DeadlineFilterForm } from "./_components/DeadlineFilterForm";
import { DeadlineStatRow, type DeadlineStats } from "./_components/DeadlineStatRow";
import { DeadlineViewBody } from "./_components/DeadlineViewBody";
import { DeadlineViewSwitch } from "./_components/DeadlineViewSwitch";

export const metadata: Metadata = { title: "Deadlines · Oakportal" };

export default async function Page({ searchParams }: { searchParams: Promise<RawSearch> }) {
  const parsed = parseDeadlineSearch(await searchParams);
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  const search = { ...parsed, companyId: parsed.companyId ?? (await readCompanyScope(ctx)) };
  const [overdue, open, completed, unconfirmed, pending, companies, members] = await Promise.all([
    countOverdueDeadlines(ctx),
    listDeadlines(ctx, { status: ["OPEN"], limit: 1 }),
    listDeadlines(ctx, { status: ["COMPLETED"], limit: 1 }),
    listDeadlines(ctx, { unconfirmed: true, limit: 1 }),
    listDeadlines(ctx, { pending: true, limit: 1 }),
    loadCompanyChoices(ctx, [search.companyId]),
    listWorkspaceMembers(ctx),
  ]);
  const stats: DeadlineStats = { overdue, open: open.total, completed: completed.total, unconfirmed: unconfirmed.total, pending: pending.total };
  const viewHrefs = Object.fromEntries(
    DEADLINE_VIEWS.map((view) => [view, deadlineHref(search, { view, page: 1, deadline: undefined })]),
  );
  const companyOptions = companies ?? [];
  const ownerOptions = members.map((member) => ({ value: member.id, label: member.name }));
  return (
    <>
      <PageHead
        title="Deadlines"
        subtitle="ECI, Form C, AGM and Annual Return for every client, from the deadline rules"
        actions={
          <>
            <HandToScoreSlot kind="OVERDUE_DEADLINES" resource="deadlines" resourceId={null} />
            <ButtonLink href="/setup/rules">Deadline rules</ButtonLink>
          </>
        }
      />
      <ScoreWorkingSlot resource="deadlines" />
      <DeadlineStatRow stats={stats} search={search} />
      <div className="tools">
        <div className="tools-l">
          <DeadlineFilingChips search={search} />
          <DeadlineCheckChip search={search} />
          {search.status || search.overdue || search.unconfirmed || search.pending || search.check ? (
            <ButtonLink size="sm" href={deadlineHref(search, { status: undefined, overdue: undefined, unconfirmed: undefined, pending: undefined, check: undefined, from: undefined, to: undefined, page: 1, deadline: undefined })}>
              Clear status filter
            </ButtonLink>
          ) : null}
          <DeadlineActiveFilters search={search} companies={companyOptions} owners={ownerOptions} />
        </div>
        <div className="tools-r">
          <Suspense fallback={null}>
            <DeadlineViewSwitch value={search.view} hrefs={viewHrefs} />
          </Suspense>
          <Suspense fallback={null}>
            <DeadlineFilterForm search={search} companies={companyOptions} owners={ownerOptions} />
          </Suspense>
        </div>
      </div>
      <DeadlineViewBody search={search} />
      {search.deadline ? (
        <DeadlineDrawerFrame closeHref={deadlineHref(search, { deadline: undefined })}>
          <DeadlineDrawerBody deadlineId={search.deadline} backHref={deadlineHref(search, { deadline: undefined })} />
        </DeadlineDrawerFrame>
      ) : null}
    </>
  );
}
