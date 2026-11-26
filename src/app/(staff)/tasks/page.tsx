import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, EmptyState, InlineSearch, PageHead, type SelectOption } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { readCompanyScope } from "../_shared/read-company-scope";
import { listCompanies } from "@/server/companies/list-companies";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { listTasks } from "@/server/tasks/list-tasks";
import { NewTaskButton } from "./_components/NewTaskButton";
import { TaskBoard } from "./_components/TaskBoard";
import { TaskActiveFilters } from "./_components/TaskActiveFilters";
import { TaskFilterBar } from "./_components/TaskFilterBar";
import { TaskQuickChips } from "./_components/TaskQuickChips";
import { TaskTable } from "./_components/TaskTable";
import { TaskViewToggle } from "./_components/TaskViewToggle";
import { groupTasksForBoard } from "./_lib/group-tasks-for-board";
import { readTaskListFilters } from "./_lib/read-task-list-filters";
import { toTaskView } from "./_lib/to-task-view";

export const metadata: Metadata = { title: "Tasks · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const parsed = readTaskListFilters(await searchParams);
  const ctx = await requireCtx();
  const filters = { ...parsed, companyId: parsed.companyId ?? (await readCompanyScope(ctx)) };
  const [canCompanies, canPipelines] = await Promise.all([
    hasPermission(ctx, "companies", "read"),
    hasPermission(ctx, "pipelines", "read"),
  ]);
  const [list, companies, members, pipelines] = await Promise.all([
    listTasks(ctx, {
      quick: filters.quick,
      status: filters.status,
      companyId: filters.companyId,
      ownerId: filters.ownerId,
      search: filters.q || undefined,
      limit: 200,
    }),
    canCompanies ? listCompanies(ctx, { limit: 500 }) : Promise.resolve(null),
    listWorkspaceMembers(ctx),
    canPipelines ? listPipelines(ctx, {}) : Promise.resolve([]),
  ]);
  const rows = list.rows.map(toTaskView);
  const companyOptions: SelectOption[] | null = companies ? companies.rows.map((row) => ({ value: row.id, label: row.name })) : null;
  const ownerOptions: SelectOption[] = members.map((member) => ({ value: member.id, label: member.name }));
  const pipelineOptions: SelectOption[] = pipelines.flatMap((pipeline) =>
    pipeline.liveVersion ? [{ value: pipeline.liveVersion.id, label: pipeline.name }] : [],
  );
  return (
    <>
      <PageHead
        breadcrumb="Work"
        title="Tasks"
        subtitle="Work tracked through pipelines; open a task to work its current stage"
        actions={
          <>
            <ButtonLink href="/pipelines">Manage pipelines</ButtonLink>
            <NewTaskButton companies={companyOptions} owners={ownerOptions} pipelines={pipelineOptions} />
          </>
        }
      />
      <div className="tools">
        <div className="tools-l">
          <TaskQuickChips filters={filters} />
          <Suspense fallback={null}>
            <InlineSearch placeholder="Search tasks, companies or pipelines" />
          </Suspense>
          <Suspense fallback={null}>
            <TaskFilterBar filters={filters} companies={companyOptions} owners={ownerOptions} />
          </Suspense>
          <TaskActiveFilters filters={filters} companies={companyOptions} owners={ownerOptions} />
        </div>
        <Suspense fallback={null}>
          <TaskViewToggle view={filters.view} />
        </Suspense>
      </div>
      {filters.view === "board" ? (
        rows.length === 0 ? (
          <EmptyState title="No tasks match" description="Try another filter, or create a task." />
        ) : (
          <TaskBoard columns={groupTasksForBoard(rows)} />
        )
      ) : (
        <section className="card" aria-label="Tasks">
          <TaskTable rows={rows} />
        </section>
      )}
      {list.total > list.rows.length ? (
        <p className="foot-note">
          Showing the first {list.rows.length} of {list.total} tasks. Narrow the filters to see the rest.
        </p>
      ) : null}
    </>
  );
}
