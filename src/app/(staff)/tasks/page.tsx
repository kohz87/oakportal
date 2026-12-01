import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, InlineSearch, PageHead, Pager, withSort, type SelectOption } from "@/components/ui";
import { readSort } from "@/lib/sort/read-sort";
import { TASK_SORT_KEYS } from "@/server/tasks/task-sort-keys";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { liveCompanyId } from "../_shared/live-company-id";
import { readCompanyScope } from "../_shared/read-company-scope";
import { loadCompanyChoices } from "../_shared/load-company-choices";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { listTasks } from "@/server/tasks/list-tasks";
import { countTasksByPipeline } from "@/server/tasks/count-tasks-by-pipeline";
import { listBoardStages } from "@/server/tasks/list-board-stages";
import { readPage } from "@/lib/url/read-page";
import { firstParam } from "@/lib/url/first-param";
import { NewTaskButton } from "./_components/NewTaskButton";
import { TaskDrawerBody } from "./_components/TaskDrawerBody";
import { TaskDrawerFrame } from "./_components/TaskDrawerFrame";
import { TaskCapNote } from "./_components/TaskCapNote";
import { TaskBoard } from "./_components/TaskBoard";
import { TaskActiveFilters } from "./_components/TaskActiveFilters";
import { TaskFilterBar } from "./_components/TaskFilterBar";
import { TaskQuickChips } from "./_components/TaskQuickChips";
import { TaskTable } from "./_components/TaskTable";
import { TaskViewToggle } from "./_components/TaskViewToggle";
import { buildTaskListHref } from "./_lib/task-filter-href";
import { pickBoardPipeline } from "./_lib/pick-board-pipeline";
import { TaskBoardPipelinePicker } from "./_components/TaskBoardPipelinePicker";
import { groupTasksForBoard } from "./_lib/group-tasks-for-board";
import { readTaskListFilters } from "./_lib/read-task-list-filters";
import { toTaskView } from "./_lib/to-task-view";
import { taskFilterLabels } from "./_lib/task-filter-labels";
import { clearCompanyScopeHref } from "../_shared/clear-company-scope-href";

const TABLE_PAGE_SIZE = 50;
const BOARD_PAGE_SIZE = 200;

export const metadata: Metadata = { title: "Tasks · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const rawSearch = await searchParams;
  const parsed = readTaskListFilters(rawSearch);
  const page = readPage(rawSearch.page);
  const taskId = firstParam(rawSearch.task)?.trim() || undefined;
  const ctx = await requireCtx();
  const filters = { ...parsed, companyId: parsed.companyId ? await liveCompanyId(ctx, parsed.companyId) : await readCompanyScope(ctx) };
  // Only the table sorts; the board keeps its own columns and order.
  const sort = filters.view === "board" ? undefined : readSort(rawSearch, TASK_SORT_KEYS);
  const canPipelines = await hasPermission(ctx, "pipelines", "read");
  const pageSize = filters.view === "board" ? BOARD_PAGE_SIZE : TABLE_PAGE_SIZE;
  // The board shows one pipeline: its chips count every matching task, and only that pipeline's tasks are paged.
  const boardCounts = filters.view === "board"
    ? await countTasksByPipeline(ctx, { quick: filters.quick, status: filters.status, companyId: filters.companyId, ownerId: filters.ownerId, search: filters.q || undefined })
    : [];
  const boardPick = pickBoardPipeline(boardCounts, filters.pipeline);
  const [list, companies, members, pipelines, boardStages] = await Promise.all([
    listTasks(ctx, {
      pipelineId: filters.view === "board" ? (boardPick.pipelineId ?? undefined) : undefined,
      quick: filters.quick,
      status: filters.status,
      companyId: filters.companyId,
      ownerId: filters.ownerId,
      search: filters.q || undefined,
      // The table leaves cancelled tasks out of its list unless Status says Cancelled; the board has a Cancelled column of its own.
      hideCancelled: filters.view !== "board",
      sort,
      limit: pageSize,
      page,
    }),
    loadCompanyChoices(ctx, [filters.companyId]),
    listWorkspaceMembers(ctx),
    canPipelines ? listPipelines(ctx, {}) : Promise.resolve([]),
    boardPick.pipelineId ? listBoardStages(ctx, { pipelineId: boardPick.pipelineId }) : Promise.resolve([]),
  ]);
  const rows = list.rows.map((row) => toTaskView(row));
  const companyOptions: SelectOption[] | null = companies;
  const ownerOptions: SelectOption[] = members.map((member) => ({ value: member.id, label: member.name }));
  const pipelineOptions: SelectOption[] = pipelines.flatMap((pipeline) =>
    pipeline.liveVersion ? [{ value: pipeline.liveVersion.id, label: pipeline.name }] : [],
  );
  // Only a company that is in the dropdown can be preselected (a stale or unreadable one would show no option).
  const defaultCompanyId = companyOptions?.some((option) => typeof option !== "string" && option.value === filters.companyId) ? filters.companyId : undefined;
  // The signed-in person owns a new task unless someone else is picked (mockup: Owner defaults to the signed-in user).
  const defaultOwnerId = ownerOptions.some((option) => typeof option !== "string" && option.value === ctx.userId) ? (ctx.userId ?? undefined) : undefined;
  const listHref = buildTaskListHref(filters.view === "board" ? { ...filters, pipeline: boardPick.selected ?? undefined } : filters);
  // Rows, the drawer and the pager keep the table's order; the header links sort from the plain list link.
  const hrefBase = withSort(listHref, sort);
  const search = (
    <Suspense fallback={null}>
      <InlineSearch maxLength={200} placeholder="Search tasks" />
    </Suspense>
  );
  const filterBar = (
    <Suspense fallback={null}>
      <TaskFilterBar filters={filters} companies={companyOptions} owners={ownerOptions} search={filters.view === "board" ? search : undefined} />
    </Suspense>
  );
  return (
    <>
      <PageHead
        title="Tasks"
        subtitle="Work tracked through pipelines; open a task to work its current stage"
        actions={
          <>
            <ButtonLink href="/pipelines">Manage pipelines</ButtonLink>
            <NewTaskButton companies={companyOptions} owners={ownerOptions} pipelines={pipelineOptions} defaultCompanyId={defaultCompanyId} defaultOwnerId={defaultOwnerId} />
          </>
        }
      />
      <div className="tools">
        <div className="tools-l">
          <TaskQuickChips filters={filters} />
          <TaskActiveFilters filters={filters} companies={companyOptions} owners={ownerOptions} />
        </div>
        <div className="tools-r">
          {filters.view === "board" ? filterBar : null}
          <Suspense fallback={null}>
            <TaskViewToggle view={filters.view} />
          </Suspense>
        </div>
      </div>
      {filters.view === "board" ? (
        <>
          <TaskBoardPipelinePicker options={boardPick.options} selected={boardPick.selected} hrefFor={(pipelineId) => buildTaskListHref({ ...filters, pipeline: pipelineId })} />
          <TaskBoard columns={groupTasksForBoard(rows, boardStages)} hrefBase={hrefBase} />
        </>
      ) : (
        <section className="card" aria-label="Tasks">
          <TaskTable
            rows={rows}
            hrefBase={hrefBase}
            search={search}
            filters={filterBar}
            searchText={filters.q}
            filterLabels={taskFilterLabels(filters, companyOptions, ownerOptions)}
            clearHref={clearCompanyScopeHref(buildTaskListHref({ view: filters.view }))}
            sort={{ current: sort, baseHref: listHref, presorted: true }}
          />
        </section>
      )}
      {taskId ? (
        <TaskDrawerFrame closeHref={hrefBase}>
          <TaskDrawerBody taskId={taskId} closeHref={hrefBase} />
        </TaskDrawerFrame>
      ) : null}
      {list.capped ? <TaskCapNote /> : null}
      <Pager page={page} pageSize={pageSize} total={list.total} baseHref={hrefBase} noun={["task", "tasks"]} />
    </>
  );
}
