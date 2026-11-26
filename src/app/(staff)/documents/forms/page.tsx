import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listForms } from "@/server/forms/list-forms";
import { FormListCard } from "./_components/FormListCard";
import { FormStatusTabs } from "./_components/FormStatusTabs";
import { NewFormPanel } from "./_components/NewFormPanel";
import { readTab } from "./_lib/read-tab";

export const metadata: Metadata = { title: "Forms · Oakportal" };

const TABS = ["all", "draft", "published", "archived"] as const;

// The forms list: every form with its status and counts, a status filter, and a panel to start a new form.
export default async function Page(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await props.searchParams;
  const ctx = await requireCtx();
  const active = readTab(params.status, TABS);
  const forms = await listForms(ctx, { status: "all" });
  const counts = {
    all: forms.length,
    draft: forms.filter((form) => form.status === "DRAFT").length,
    published: forms.filter((form) => form.status === "PUBLISHED").length,
    archived: forms.filter((form) => form.status === "ARCHIVED").length,
  };
  const wanted = active === "all" ? null : active === "draft" ? "DRAFT" : active === "published" ? "PUBLISHED" : "ARCHIVED";
  const rows = wanted ? forms.filter((form) => form.status === wanted) : forms;
  const showNew = params.new !== undefined;
  return (
    <>
      <PageHead
        breadcrumb="Documents"
        title="Forms"
        subtitle="Multi-step forms with public links, drafts, uploads and AI review"
        actions={<ButtonLink href="/documents/forms?new=1" variant="primary" icon="plus">New form</ButtonLink>}
      />
      <FormStatusTabs active={active} counts={counts} />
      <div className="row">
        <section className="grow" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {rows.length === 0 ? (
            <EmptyState title="No forms here yet" description="Start a form with New form. Nothing is public until you publish it." />
          ) : (
            rows.map((form) => (
              <FormListCard
                key={form.id}
                id={form.id}
                title={form.title}
                status={form.status}
                tags={form.tags}
                fieldCount={form.fieldCount}
                submissionsCount={form.submissionsCount}
                updatedAt={form.updatedAt}
              />
            ))
          )}
        </section>
        {showNew ? (
          <aside className="side-col">
            <NewFormPanel />
          </aside>
        ) : null}
      </div>
    </>
  );
}
