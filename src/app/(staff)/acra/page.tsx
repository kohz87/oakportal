import type { Metadata } from "next";
import { ButtonLink, DeferredControl, InlineSearch, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { firstParam } from "@/lib/url/first-param";
import { findClientCompanyIds } from "@/server/acra/find-client-company-ids";
import { getAcraSyncState } from "@/server/acra/get-acra-sync-state";
import { searchAcraEntities } from "@/server/acra/search-acra-entities";
import { AcraProspectDialog } from "./_components/AcraProspectDialog";
import { AcraTable, type AcraRow } from "./_components/AcraTable";
import { describeAcraSync } from "./_lib/describe-acra-sync";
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
  const syncState = await getAcraSyncState(ctx);
  const found = await searchAcraEntities(ctx, { query });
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
  return (
    <>
      <PageHead
        title="ACRA records"
        subtitle={"A local copy of ACRA entity data, used by the company name check and BizFile review · " + sync.charAt(0).toLowerCase() + sync.slice(1)}
        actions={
          <>
            <DeferredControl label="Sync now" connector="ACRA" />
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
          emptyText={query ? "No ACRA entities match" : "No ACRA entities yet"}
          emptyHint={query ? "Try part of the name or the first digits of the UEN." : "The ACRA sync is not available yet because it needs the ACRA connection. Records will appear here once it is set up and has run."}
        />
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
