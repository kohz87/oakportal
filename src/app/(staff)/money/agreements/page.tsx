import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, DataTable, describeEmpty, EmptyClear, EmptyState, InlineSearch, PageHead, Pill, TableToolbar, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { dateText } from "@/lib/labels/date-text";
import { readSort } from "@/lib/sort/read-sort";
import { firstParam } from "@/lib/url/first-param";
import { AGREEMENTS_LIST_LIMIT, listAgreements } from "@/server/agreements/list-agreements";
import type { AgreementListRow } from "@/server/agreements/agreement-list-row";
import { agreementStatusView } from "./_lib/agreement-status-view";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { CompanyScopeChip } from "../../_shared/CompanyScopeChip";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { optionLabel } from "../../_shared/option-label";
import { readCompanyScope } from "../../_shared/read-company-scope";

export const metadata: Metadata = { title: "Agreements · Oakportal" };

const SORT_KEYS = ["companyName", "title", "status", "agreementDate", "effectiveDate", "renewalDate", "itemCount"] as const;

const COLUMNS: DataColumn<AgreementListRow>[] = [
  { key: "companyName", label: "Company", render: (row) => <b>{row.companyName}</b> },
  { key: "title", label: "Engagement letter" },
  {
    key: "status",
    label: "Status",
    render: (row) => {
      const view = agreementStatusView(row.status, row.activatedAt);
      return <Pill tone={view.tone}>{view.label}</Pill>;
    },
    sortValue: (row) => agreementStatusView(row.status, row.activatedAt).label,
  },
  { key: "agreementDate", label: "Dated", width: "nowrap", render: (row) => dateText(row.agreementDate) },
  { key: "effectiveDate", label: "Effective", width: "nowrap", render: (row) => (row.effectiveDate ? dateText(row.effectiveDate) : "Not yet") },
  { key: "renewalDate", label: "Renews", width: "nowrap", render: (row) => (row.renewalDate ? dateText(row.renewalDate) : "—") },
  { key: "itemCount", label: "Services", numeric: true, width: "nowrap" },
];

// Every service agreement in the workspace, or those of the company picked in the header: search by company or letter, sort by any
// column, open one, or start a new one.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const q = firstParam(params.q)?.trim().slice(0, 200) || undefined;
  const ctx = await requireCtx();
  if (!(await hasPermission(ctx, "billing", "read"))) {
    return <EmptyState title="You cannot see agreements" description="Ask an administrator for billing access." />;
  }
  const companyId = await readCompanyScope(ctx);
  const [rows, canCreate] = await Promise.all([listAgreements(ctx, { q, companyId }), hasPermission(ctx, "billing", "create")]);
  const companies = companyId ? await loadCompanyChoices(ctx, [companyId]) : null;
  const companyLabel = companyId ? optionLabel(companies, companyId) : null;
  const sort = readSort(params, SORT_KEYS);
  const empty = describeEmpty({
    noun: "agreements",
    search: q,
    filters: companyLabel ? [companyLabel] : [],
    firstRun: { title: "No service agreements yet", hint: "Start one with New agreement. It sets up the engagement letter, the services and their fees." },
  });
  return (
    <>
      <PageHead
        title="Agreements"
        subtitle="Service agreements and engagement letters for your clients"
        actions={canCreate ? <ButtonLink href="/money/agreements/new" variant="primary" icon="plus">New agreement</ButtonLink> : null}
      />
      {companyLabel ? <CompanyScopeChip label={companyLabel} next={"/money/agreements" + (q ? "?q=" + encodeURIComponent(q) : "")} /> : null}
      <section className="card">
        <div className="stack">
          <TableToolbar
            search={
              <Suspense fallback={null}>
                <InlineSearch maxLength={200} placeholder="Search company or letter" />
              </Suspense>
            }
          />
          <DataTable
            columns={COLUMNS}
            rows={rows}
            rowKey={(row) => row.id}
            rowHref={(row) => "/money/agreements/" + row.id}
            sort={{ current: sort, baseHref: "/money/agreements" + (q ? "?q=" + encodeURIComponent(q) : "") }}
            emptyText={empty.title}
            emptyHint={empty.hint}
            emptyAction={<EmptyClear empty={empty} href={companyId ? clearCompanyScopeHref("/money/agreements") : "/money/agreements"} />}
          />
          {rows.length >= AGREEMENTS_LIST_LIMIT ? <p className="foot-note">Showing the newest {AGREEMENTS_LIST_LIMIT} agreements. Search to find an older one.</p> : null}
        </div>
      </section>
    </>
  );
}
