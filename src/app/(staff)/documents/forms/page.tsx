import type { Metadata } from "next";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listFormCompletion } from "@/server/forms/list-form-completion";
import { listForms } from "@/server/forms/list-forms";
import { listOptionPresets } from "@/server/forms/list-option-presets";
import { listRecentSubmissions } from "@/server/forms/list-recent-submissions";
import { FormListCard } from "./_components/FormListCard";
import { FormStatusTabs } from "./_components/FormStatusTabs";
import { FormsSideColumn } from "./_components/FormsSideColumn";
import { NewFormButton } from "./_components/NewFormButton";
import { PresetListsButton } from "./_components/PresetListsButton";
import { readTab } from "./_lib/read-tab";

export const metadata: Metadata = { title: "Forms · Oakportal" };

const TABS = ["all", "draft", "published", "archived"] as const;

// The forms list: every form with its status and counts, a status filter, and a side column of warnings and recent responses.
export default async function Page(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await props.searchParams;
  const ctx = await requireCtx();
  const active = readTab(params.status, TABS);
  const [canCreate, forms, completion, recent, presets] = await Promise.all([
    hasPermission(ctx, "forms", "create"),
    listForms(ctx, { status: "all" }),
    listFormCompletion(ctx),
    listRecentSubmissions(ctx),
    listOptionPresets(ctx),
  ]);
  const counts = {
    all: forms.length,
    draft: forms.filter((form) => form.status === "DRAFT").length,
    published: forms.filter((form) => form.status === "PUBLISHED").length,
    archived: forms.filter((form) => form.status === "ARCHIVED").length,
  };
  const wanted = active === "all" ? null : active === "draft" ? "DRAFT" : active === "published" ? "PUBLISHED" : "ARCHIVED";
  const rows = wanted ? forms.filter((form) => form.status === wanted) : forms;
  const isWarning = (form: (typeof forms)[number]) => form.status === "PUBLISHED" && form.fieldCount === 0;
  return (
    <>
      <PageHead
        title="Forms"
        subtitle="Multi-step forms with public links, drafts, uploads and AI review"
        actions={
          <>
            <PresetListsButton presets={presets.map((p) => ({ id: p.id, name: p.name, optionCount: p.optionCount }))} />
            {canCreate ? <NewFormButton /> : null}
          </>
        }
      />
      <FormStatusTabs active={active} counts={counts} />
      <div className="row">
        <section className="grow frm-col">
          {rows.length === 0 ? (
            <EmptyState
              title={active === "all" ? "No forms yet" : "No forms with this status"}
              description={active === "all" ? "Use New form to build one, then publish it to get a public link." : "Try another tab."}
            />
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
              completion={completion.get(form.id) ?? null}
              warning={isWarning(form)}
            />
          ))}
        </section>
        <FormsSideColumn
          warnings={forms.filter(isWarning).map((form) => ({ id: form.id, title: form.title }))}
          recent={recent}
        />
      </div>
    </>
  );
}
