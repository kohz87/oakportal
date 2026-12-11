import type { Metadata } from "next";
import { Suspense } from "react";
import { describeEmpty, EmptyClear, EmptyState, InlineSearch, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { countNewResponsesByForm } from "@/server/forms/count-new-responses-by-form";
import { listFormCompletion } from "@/server/forms/list-form-completion";
import { listForms } from "@/server/forms/list-forms";
import { listOptionPresets } from "@/server/forms/list-option-presets";
import { listRecentSubmissions } from "@/server/forms/list-recent-submissions";
import { FormListCard } from "./_components/FormListCard";
import { FormStatusTabs } from "./_components/FormStatusTabs";
import { FormsSideColumn } from "./_components/FormsSideColumn";
import { NewFormButton } from "./_components/NewFormButton";
import { PresetListsButton } from "./_components/PresetListsButton";
import { matchFormSearch } from "./_lib/match-form-search";
import { readTab } from "./_lib/read-tab";

export const metadata: Metadata = { title: "Forms · Oakportal" };

const TABS = ["all", "draft", "published", "archived"] as const;

// The forms list: every form with its status and counts, a status filter, and a side column of warnings and recent responses.
export default async function Page(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await props.searchParams;
  const ctx = await requireCtx();
  const active = readTab(params.status, TABS);
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const [canCreate, allForms, completion, recent, presets, newByForm] = await Promise.all([
    hasPermission(ctx, "forms", "create"),
    listForms(ctx, { status: "all" }),
    listFormCompletion(ctx),
    listRecentSubmissions(ctx),
    listOptionPresets(ctx),
    countNewResponsesByForm(ctx),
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
            <PresetListsButton presets={presets.map((p) => ({ id: p.id, name: p.name, optionCount: p.optionCount }))} />
            {canCreate ? <NewFormButton /> : null}
          </>
        }
      />
      <div className="tools">
        <Suspense fallback={null}>
          <InlineSearch maxLength={200} placeholder="Search forms by name or tag" />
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
          {rows.map((form) => (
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
            />
          ))}
        </section>
        <FormsSideColumn
          warnings={allForms.filter(isWarning).map((form) => ({ id: form.id, title: form.title }))}
          recent={recent}
        />
      </div>
    </>
  );
}
