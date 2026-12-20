import type { Metadata } from "next";
import { ButtonLink, InlineSearch, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { firstParam } from "@/lib/url/first-param";
import { findClientCompanyIds } from "@/server/acra/find-client-company-ids";
import { getAcraSyncState } from "@/server/acra/get-acra-sync-state";
import { hasAcraData } from "@/server/acra/has-acra-data";
import { readAcraRefusedDrops } from "@/server/acra/sync/read-acra-refused-drops";
import { ACRA_SEARCH_LIMIT, searchAcraEntities } from "@/server/acra/search-acra-entities";
import { AcraProspectDialog } from "./_components/AcraProspectDialog";
import { AcceptSmallerRegisterButton } from "./_components/AcceptSmallerRegisterButton";
import { AcraTable, type AcraRow } from "./_components/AcraTable";
import { SyncNowButton } from "./_components/SyncNowButton";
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
  const ctx = await requireCtx();
  const [syncState, canSync] = await Promise.all([getAcraSyncState(ctx), hasPermission(ctx, "acra", "update")]);
  const fetched = await searchAcraEntities(ctx, { query });
  const more = fetched.length > ACRA_SEARCH_LIMIT;
  const found = more ? fetched.slice(0, ACRA_SEARCH_LIMIT) : fetched;
  const clientIds = await findClientCompanyIds(ctx, found.map((row) => row.uen));
  const listHref = "/acra" + (query ? "?q=" + encodeURIComponent(query) : "");
  const rows: AcraRow[] = found.map((row) => {
    const clientId = clientIds.get(row.uen) ?? null;
    return {
      uen: row.uen,
      entityName: row.entityName,
      entityType: row.entityType.charAt(0).toUpperCase() + row.entityType.slice(1).toLowerCase(),
      entityStatus: row.entityStatus,
      registrationIncorporateDate: row.registrationIncorporateDate,
      primarySsic: [row.primarySsicCode, row.primarySsicDescription].filter(Boolean).join(" "),
      href: clientId ? "/companies/" + clientId : listHref + (query ? "&" : "?") + "add=" + encodeURIComponent(row.uen),
    };
  });
  const prospect = adding ? found.find((row) => row.uen === adding && !clientIds.has(row.uen)) : undefined;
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
            <ButtonLink href={"/acra/export" + (query ? "?q=" + encodeURIComponent(query) : "")} icon="docs" prefetch={false}>
              Export CSV
            </ButtonLink>
          </>
        }
      />
      <section className="card">
        <AcraTable
          rows={rows}
          search={<InlineSearch maxLength={100} placeholder="Search entity name or UEN" />}
          emptyText={!hasData ? canSync ? "No ACRA data in Oakportal yet. Use Sync now to download it." : "No ACRA data in Oakportal yet. Ask an admin to run Sync now." : query ? "No ACRA entities match" : "No ACRA entities yet"}
          emptyHint={hasData && query ? "Try part of the name or the first digits of the UEN." : undefined}
        />
        {syncError ? <p role="alert" className="foot-note">{syncError}</p> : null}
        {syncError && canSync && describeAcraRefusal(syncState) ? <AcceptSmallerRegisterButton refusal={JSON.stringify(readAcraRefusedDrops(syncState?.refusedDrops))} /> : null}
        {more ? <p className="foot-note">Showing the first {ACRA_SEARCH_LIMIT} by name. Search by name or UEN to find others.</p> : null}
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
