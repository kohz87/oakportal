import type { Metadata } from "next";
import { ButtonLink, InlineSearch, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { readSort } from "@/lib/sort/read-sort";
import { firstParam } from "@/lib/url/first-param";
import { readPage } from "@/lib/url/read-page";
import { ACRA_SORT_KEYS } from "@/server/acra/acra-sort-keys";
import { findClientCompanyIds } from "@/server/acra/find-client-company-ids";
import { getAcraEntity } from "@/server/acra/get-acra-entity";
import { getAcraSyncState } from "@/server/acra/get-acra-sync-state";
import { hasAcraData } from "@/server/acra/has-acra-data";
import { readAcraRefusedDrops } from "@/server/acra/sync/read-acra-refused-drops";
import { ACRA_PAGE_SIZE, searchAcraEntities } from "@/server/acra/search-acra-entities";
import { AcraProspectDialog } from "./_components/AcraProspectDialog";
import { AcceptSmallerRegisterButton } from "./_components/AcceptSmallerRegisterButton";
import { AcraTable } from "./_components/AcraTable";
import { SyncNowButton } from "./_components/SyncNowButton";
import { acraListHref } from "./_lib/acra-list-href";
import { buildAcraRow } from "./_lib/build-acra-row";
import { describeAcraRefusal } from "./_lib/describe-acra-refusal";
import { describeAcraSync } from "./_lib/describe-acra-sync";
import { describeAcraSyncError } from "./_lib/describe-acra-sync-error";
import { isAcraSyncRunning } from "./_lib/is-acra-sync-running";
import { formatAcraDate } from "./_lib/format-acra-date";

export const metadata: Metadata = { title: "ACRA records · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const typed = (firstParam(raw.q) ?? "").trim().slice(0, 100);
  // One character is too short to search on, so it shows the unfiltered list.
  const query = typed.length >= 2 ? typed : "";
  const adding = (firstParam(raw.add) ?? "").trim().slice(0, 40);
  const sort = readSort(raw, ACRA_SORT_KEYS);
  const ctx = await requireCtx();
  const [syncState, canSync] = await Promise.all([getAcraSyncState(ctx), hasPermission(ctx, "acra", "update")]);
  const result = await searchAcraEntities(ctx, { query, page: readPage(raw.page), sort });
  const found = result.rows;
  const clientIds = await findClientCompanyIds(ctx, found.map((row) => row.uen));
  // The link a row, the pager and the dialog's Close go back to: the same search, order and page.
  const listHref = acraListHref({ query, sort, page: result.page });
  const rows = found.map((row) => {
    const clientId = clientIds.get(row.uen) ?? null;
    return buildAcraRow(row, clientId ? "/companies/" + clientId : acraListHref({ query, sort, page: result.page, add: row.uen }));
  });
  const entity = adding ? await getAcraEntity(ctx, adding) : null;
  const prospect = entity && !(await findClientCompanyIds(ctx, [entity.uen])).has(entity.uen) ? entity : undefined;
  const sync = describeAcraSync(syncState);
  const syncError = describeAcraSyncError(syncState, canSync);
  const hasData = found.length > 0 || (await hasAcraData(ctx));
  return (
    <>
      <PageHead
        title="ACRA records"
        subtitle={"A local copy of ACRA entity data, used to verify company records and to fill in new companies an agent proposes · " + sync.charAt(0).toLowerCase() + sync.slice(1)}
        actions={
          <>
            {canSync ? <SyncNowButton running={isAcraSyncRunning(syncState)} /> : null}
            <ButtonLink href={acraListHref({ query, sort, page: 1 }).replace("/acra", "/acra/export")} icon="docs" prefetch={false}>
              Export CSV
            </ButtonLink>
          </>
        }
      />
      <section className="card">
        <AcraTable
          rows={rows}
          search={<InlineSearch maxLength={100} placeholder="Search entity name or UEN" />}
          sort={{ current: sort, baseHref: acraListHref({ query, page: 1 }) }}
          emptyText={!hasData ? canSync ? "No ACRA data in Oakportal yet. Use Sync now to download it." : "No ACRA data in Oakportal yet. Ask an admin to run Sync now." : query ? "No ACRA entities match" : "No ACRA entities yet"}
          emptyHint={hasData && query ? "Try part of the name or the first digits of the UEN." : undefined}
        />
        <Pager page={result.page} pageSize={ACRA_PAGE_SIZE} total={result.total} more={result.more} baseHref={listHref} noun={["record", "records"]} />
        {result.more ? <p className="foot-note">Showing the first 2,000 matches. Type more of the name or UEN to narrow it.</p> : null}
        {syncError ? <p role="alert" className="foot-note">{syncError}</p> : null}
        {syncError && canSync && describeAcraRefusal(syncState) ? <AcceptSmallerRegisterButton refusal={JSON.stringify(readAcraRefusedDrops(syncState?.refusedDrops))} /> : null}
      </section>
      {prospect ? (
        <AcraProspectDialog
          uen={prospect.uen}
          name={prospect.entityName}
          entityType={prospect.entityType}
          companyTypeDescription={prospect.companyTypeDescription}
          closeHref={listHref}
          facts={[prospect.entityType, prospect.entityStatus, formatAcraDate(prospect.registrationIncorporateDate)].filter(Boolean).join(" · ")}
        />
      ) : null}
    </>
  );
}
