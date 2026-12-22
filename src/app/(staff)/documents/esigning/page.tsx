import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, describeEmpty, EmptyClear, InlineSearch, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import { hasPermission } from "@/lib/permissions/has-permission";
import { ENVELOPE_PAGE_SIZE } from "@/server/esigning/load-envelope-page";
import { readClampedPage } from "@/lib/sort/read-clamped-page";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { CompanyScopeChip } from "../../_shared/CompanyScopeChip";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { optionLabel } from "../../_shared/option-label";
import { readCompanyScope } from "../../_shared/read-company-scope";
import { countUnlistedSharePointFilings } from "@/server/sharepoint/filing/count-unlisted-sharepoint-filings";
import { listSharePointFilings } from "@/server/sharepoint/filing/list-sharepoint-filings";
import { loadIfPermitted } from "../../companies/_lib/load-if-permitted";
import { SharePointFilingCard } from "./_components/SharePointFilingCard";
import { EsigningCards } from "./_components/EsigningCards";
import { EsigningQueueTable } from "./_components/EsigningQueueTable";
import { EsigningTabs } from "./_components/EsigningTabs";
import { EsigningMoreMenu } from "./_components/EsigningMoreMenu";
import { savedViewsKey } from "./_lib/saved-views-key";
import { EsigningDropStrip } from "./_components/EsigningDropStrip";
import { EsigningViewToggle } from "./_components/EsigningViewToggle";
import { buildEnvelopeListHref } from "./_lib/envelope-list-href";
import { envelopeFilterLabels } from "./_lib/envelope-filter-labels";
import { FocusReturnedEnvelope } from "./_components/FocusReturnedEnvelope";
import { ListLoadError } from "./_components/ListLoadError";
import { ListPending } from "./_components/ListPending";
import { listNotes } from "./_lib/list-notes";
import { readEnvelopeListParams } from "./_lib/read-envelope-list-params";
import { withRelativeDates } from "./_lib/with-relative-dates";

export const metadata: Metadata = { title: "E-signing · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The e-signing list, limited to the company picked in the top bar: tabs with counts (and a note when they are filtered), search, a table or cards view, and a "…" with the saved views, and paging.
export default async function Page({ searchParams }: PageProps) {
  let params = readEnvelopeListParams(await searchParams);
  const ctx = await requireCtx();
  const companyId = await readCompanyScope(ctx);
  let list: Awaited<ReturnType<typeof listEnvelopes>> | null = null;
  try {
    // A page past the end reads the last page; the links below then carry that page.
    list = await readClampedPage(params.page, ENVELOPE_PAGE_SIZE, (page) =>
      listEnvelopes(ctx, { status: params.tab, q: params.q || null, companyName: params.company || null, page, sort: params.sort, companyId }, { matchLines: true, followUp: true }),
    );
    params = { ...params, page: list.page };
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof PermissionError) throw err;
    logger.error("envelope list failed to load", { error: err instanceof Error ? err.name : "unknown" });
  }
  // Cancel in the wizard returns to this view of the list (its tab, search and page).
  const newHref = "/documents/esigning/new?back=" + encodeURIComponent(buildEnvelopeListHref(params));
  const head = (
    <PageHead
      title="E-signing"
      subtitle="Prepare, send and track documents for signature; signers use a link, no account needed"
      actions={
        <ButtonLink href={newHref} variant="primary" icon="plus">
          New envelope
        </ButtonLink>
      }
    />
  );
  if (!list) {
    return (
      <>
        {head}
        <ListLoadError />
      </>
    );
  }
  const listHref = buildEnvelopeListHref(params);
  const [companyChoices, filings, moreFilings, canEdit, canReadVault, canReadGenerated] = await Promise.all([
    companyId ? loadCompanyChoices(ctx, [companyId]) : null,
    loadIfPermitted(() => listSharePointFilings(ctx)),
    loadIfPermitted(() => countUnlistedSharePointFilings(ctx)),
    hasPermission(ctx, "esigning", "update"),
    hasPermission(ctx, "vault", "read"),
    hasPermission(ctx, "generation", "read"),
  ]);
  const companyLabel = companyId ? optionLabel(companyChoices, companyId) : null;
  // Relative dates are written here on the server; the table is a client component and must not compute "today" itself.
  // The wizard loads the vault and generated documents for its pickers, so a draft only opens there with those rights too.
  const rows = withRelativeDates(list.rows, { canEdit, canOpenWizard: canEdit && canReadVault && canReadGenerated });
  const empty = describeEmpty({
    noun: "envelopes",
    search: params.q,
    filters: [...(companyLabel ? [companyLabel] : []), ...envelopeFilterLabels(params)],
    firstRun: { title: "No envelopes to show", hint: "Start a new envelope to send a document for signature." },
  });
  const clearHref = buildEnvelopeListHref(params, { tab: "all", q: "", company: "" });
  const clear = <EmptyClear empty={empty} href={companyId ? clearCompanyScopeHref(clearHref) : clearHref} />;
  const search = (
    <div className="esg-search-pair">
      <Suspense fallback={null}>
        <InlineSearch maxLength={200} placeholder="Search envelopes, documents, recipients" />
      </Suspense>
      <Suspense fallback={null}>
        <InlineSearch param="company" maxLength={200} placeholder="Search company" />
      </Suspense>
    </div>
  );
  return (
    <>
      {head}
      <EsigningDropStrip newHref={newHref} />
      <SharePointFilingCard rows={filings ?? []} canEdit={canEdit} more={moreFilings ?? 0} />
      {companyId && companyLabel ? <CompanyScopeChip label={companyLabel} next={buildEnvelopeListHref(params, { page: 1 })} /> : null}
      <ListPending>
        <div className="tools">
          <EsigningTabs params={params} counts={list.counts} />
          <EsigningViewToggle params={params} />
        </div>
        {listNotes(params).map((note) => (
          <p key={note} className="foot-note">{note}</p>
        ))}
        <FocusReturnedEnvelope />
        {params.view === "table" ? (
          <section className="card esg-list">
            <EsigningQueueTable
              rows={rows}
              search={search}
              empty={empty}
              emptyAction={clear}
              listHref={listHref}
              sort={{ current: params.sort, baseHref: buildEnvelopeListHref({ ...params, sort: undefined, page: 1 }), presorted: true }}
              views={<EsigningMoreMenu params={params} storageKey={savedViewsKey(ctx.workspaceId, ctx.userId ?? "")} />}
            />
          </section>
        ) : (
          <>
            <div className="tools">{search}</div>
            <EsigningCards rows={rows} empty={empty} emptyAction={clear} listHref={listHref} />
          </>
        )}
        <Pager page={params.page} pageSize={list.pageSize} total={list.total} baseHref={buildEnvelopeListHref(params, { page: 1 })} noun={["envelope", "envelopes"]} />
      </ListPending>
    </>
  );
}
