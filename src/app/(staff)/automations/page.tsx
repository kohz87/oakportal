import type { Metadata } from "next";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { firstParam } from "@/lib/url/first-param";
import { listAutomations } from "@/server/automations/list-automations";
import { listFormChoices } from "@/server/automations/list-form-choices";
import { AutomationCard } from "./_components/AutomationCard";
import { AutomationFilterChips } from "./_components/AutomationFilterChips";
import { NewAutomationButton } from "./_components/NewAutomationButton";

export const metadata: Metadata = { title: "Automations · Oakportal" };

const FILTERS = ["all", "on", "attention", "archived"] as const;

// The automations list: cards like the pipelines list, filters for on, needing attention and archived, and a New automation button.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const shown = FILTERS.find((filter) => filter === firstParam(query.show)) ?? "all";
  const ctx = await requireCtx();
  const canCreate = await hasPermission(ctx, "automations", "update");
  const [items, forms] = await Promise.all([listAutomations(ctx, { filter: shown }), canCreate ? listFormChoices(ctx) : Promise.resolve([])]);
  const openNew = firstParam(query.new) === "1";
  const initialFormId = firstParam(query.form);
  return (
    <>
      <PageHead
        title="Automations"
        subtitle="Things that happen by themselves after a response or a completed signing, such as an AI review. Each one runs as the person who turned it on, and never sends anything to a client."
        actions={canCreate ? <NewAutomationButton forms={forms} initialFormId={initialFormId} defaultOpen={openNew} /> : null}
      />
      <AutomationFilterChips current={shown} />
      {items.length === 0 ? (
        <EmptyState title="No automations here" description="Make one to review each new form response with AI, for example." />
      ) : (
        <div className="grid min-340 pipe-grid">
          {items.map((item) => (
            <div key={item.id} className="pipe-item">
              <AutomationCard
                id={item.id}
                name={item.name}
                trigger={item.trigger as "FORM_SUBMITTED"}
                formTitle={item.formTitle}
                status={item.status}
                statusLabel={item.statusLabel}
                pausedReason={item.pausedReason}
                stepTypes={item.stepTypes}
                lastRunAt={item.lastRunAt}
                needsAttention={item.needsAttention}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
