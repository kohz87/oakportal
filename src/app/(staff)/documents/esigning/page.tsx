import type { Metadata } from "next";
import { ButtonLink, InlineSearch, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { EsigningCards } from "./_components/EsigningCards";
import { EsigningPager } from "./_components/EsigningPager";
import { EsigningQueueTable } from "./_components/EsigningQueueTable";
import { EsigningTabs } from "./_components/EsigningTabs";
import { EsigningSavedViews } from "./_components/EsigningSavedViews";
import { savedViewsKey } from "./_lib/saved-views-key";
import { EsigningDropStrip } from "./_components/EsigningDropStrip";
import { EsigningViewToggle } from "./_components/EsigningViewToggle";
import { readEnvelopeListParams } from "./_lib/read-envelope-list-params";
import { withRelativeDates } from "./_lib/with-relative-dates";

export const metadata: Metadata = { title: "E-signing · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The e-signing list: tabs with counts, search, saved views, a table or cards view, and paging.
export default async function Page({ searchParams }: PageProps) {
  const params = readEnvelopeListParams(await searchParams);
  const ctx = await requireCtx();
  const list = await listEnvelopes(ctx, { status: params.tab, q: params.q || null, page: params.page });
  // Relative dates are written here on the server; the table is a client component and must not compute "today" itself.
  const rows = withRelativeDates(list.rows);
  return (
    <>
      <PageHead
        title="E-signing"
        subtitle="Prepare, send and track documents for signature; signers use a link, no account needed"
        actions={
          <ButtonLink href="/documents/esigning/new" variant="primary" icon="plus">
            New envelope
          </ButtonLink>
        }
      />
      <EsigningDropStrip />
      <div className="tools">
        <EsigningTabs params={params} counts={list.counts} />
        <EsigningViewToggle params={params} />
      </div>
      {params.view === "table" ? (
        <section className="card">
          <EsigningQueueTable
            rows={rows}
            search={<InlineSearch placeholder="Search envelopes, documents, recipients" />}
            views={
              <details className="esg-views">
                <summary className="btn sm">Saved views</summary>
                <div className="esg-views-pop">
                  <EsigningSavedViews params={params} storageKey={savedViewsKey(ctx.workspaceId, ctx.userId ?? "")} />
                </div>
              </details>
            }
          />
        </section>
      ) : (
        <EsigningCards rows={rows} />
      )}
      <EsigningPager params={params} total={list.total} pageSize={list.pageSize} shown={list.rows.length} />
    </>
  );
}
