import type { Metadata } from "next";
import { Suspense } from "react";
import { describeEmpty, EmptyClear, EmptyState, InlineSearch, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { readPage } from "@/lib/url/read-page";
import { countNewResponsesByForm } from "@/server/forms/count-new-responses-by-form";
import { listFormCompletion } from "@/server/forms/list-form-completion";
import { listFormsNeedingAttention } from "@/server/forms/list-forms-needing-attention";
import { listForms } from "@/server/forms/list-forms";
import { listOptionPresets } from "@/server/forms/list-option-presets";
import { listRecentSubmissions } from "@/server/forms/list-recent-submissions";
import { buildFormPublicUrl } from "@/server/forms/build-form-public-url";
import { FormListCard } from "./_components/FormListCard";
import { FormSortMenu } from "./_components/FormSortMenu";
import { FormStatusTabs } from "./_components/FormStatusTabs";
import { FormsSideColumn } from "./_components/FormsSideColumn";
import { NewFormButton } from "./_components/NewFormButton";
import { PresetListsButton } from "./_components/PresetListsButton";
import { formsListHref } from "./_lib/forms-list-href";
import { matchFormSearch } from "./_lib/match-form-search";
import { readFormSort } from "./_lib/read-form-sort";
import { readTab } from "./_lib/read-tab";

export const metadata: Metadata = { title: "Forms · Oakportal" };

const TABS = ["all", "draft", "published", "archived"] as const;
const PAGE_SIZE = 50;

// The forms list: every form with its status and counts, a status filter, and a side column of warnings and recent responses.
export default async function Page(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await props.searchParams;
  const ctx = await requireCtx();
  const active = readTab(params.status, TABS);
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const sort = readFormSort(params.sort);
  const page = readPage(params.page);
  const [canCreate, canUpdate, canDelete, allForms, completion, recent, presets, newByForm, attention] = await Promise.all([
    hasPermission(ctx, "forms", "create"),
    hasPermission(ctx, "forms", "update"),
    hasPermission(ctx, "forms", "delete"),
    listForms(ctx, { status: "all", sort }),
    listFormCompletion(ctx),
    listRecentSubmissions(ctx, 8),
    listOptionPresets(ctx),
    countNewResponsesByForm(ctx),
    listFormsNeedingAttention(ctx),
  ]);
  const forms = allForms.filter((form) => matchFormSearch(form, search));
  const counts = {
    all: forms.length,
    draft: forms.filter((form) => form.status === "DRAFT").length,
    published: forms.filter((form) => form.status === "PUBLISHED").length,
    archived: forms.filter((form) => form.status === "ARCHIVED").length,
  };
  const wanted = active === "all" ? null : active === "draft" ? "DRAFT" : active === "published" ? "PUBLISHED" : "ARCHIVED";
  const rows = wanted ? forms.filter((form) => form.status === wanted) : forms;
  const empty = describeEmpty({
    noun: "forms",
    search,
    firstRun: {
      title: active === "all" ? "No forms yet" : "No forms with this status",
      hint: active === "all" ? "Use New form to build one, then publish it to get a public link." : "Try another tab.",
    },
  });
  const isWarning = (form: (typeof allForms)[number]) => form.status === "PUBLISHED" && form.fieldCount === 0;
  return (
    <>
      <PageHead
        title="Forms"
        subtitle="Multi-step forms with public links, saved drafts and file uploads"
        actions={
          <>
            <PresetListsButton presets={presets} canEdit={canUpdate} />
            {canCreate ? <NewFormButton /> : null}
          </>
        }
      />
      <div className="tools">
        <Suspense fallback={null}>
          <InlineSearch maxLength={200} placeholder="Search forms by name or tag" />
          <FormSortMenu />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <FormStatusTabs active={active} counts={counts} />
      </Suspense>
      <div className="row">
        <section className="grow frm-col">
          {rows.length === 0 ? (
            <EmptyState title={empty.title} description={empty.hint} action={<EmptyClear empty={empty} href="/documents/forms" />} />
          ) : null}
          {paginateRows(rows, page, PAGE_SIZE).map((form) => (
            <FormListCard
              key={form.id}
              id={form.id}
              title={form.title}
              status={form.status}
              tags={form.tags}
              fieldCount={form.fieldCount}
              submissionsCount={form.submissionsCount}
              updatedAt={form.updatedAt}
              description={form.description}
              createdAt={form.createdAt}
              completion={completion.get(form.id) ?? null}
              warning={isWarning(form)}
              newResponses={newByForm.get(form.id) ?? 0}
              url={form.status === "PUBLISHED" ? buildFormPublicUrl(form.publicId) : null}
              canCreate={canCreate}
              canUpdate={canUpdate}
              canDelete={canDelete}
            />
          ))}
          <Pager page={page} pageSize={PAGE_SIZE} total={rows.length} baseHref={formsListHref(search, active, sort)} noun={["form", "forms"]} label="Form pages" />
        </section>
        <FormsSideColumn attention={attention} recent={recent} />
      </div>
    </>
  );
}
