import type { Metadata } from "next";
import { ButtonLink, DeferredControl, InlineSearch, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { findClientCompanyIds } from "@/server/acra/find-client-company-ids";
import { getAcraSyncState } from "@/server/acra/get-acra-sync-state";
import { searchAcraEntities } from "@/server/acra/search-acra-entities";
import { AcraTable, type AcraRow } from "./_components/AcraTable";
import { AddAsProspectButton } from "./_components/AddAsProspectButton";
import { describeAcraSync } from "./_lib/describe-acra-sync";

export const metadata: Metadata = { title: "ACRA records · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const queryValue = Array.isArray(raw.q) ? raw.q[0] : raw.q;
  const typed = (queryValue ?? "").trim().slice(0, 100);
  // One character is too short to search on, so it shows the unfiltered list.
  const query = typed.length >= 2 ? typed : "";
  const ctx = await requireCtx();
  const syncState = await getAcraSyncState(ctx);
  const found = await searchAcraEntities(ctx, { query });
  const clientIds = await findClientCompanyIds(ctx, found.map((row) => row.uen));
  const rows: AcraRow[] = found.map((row) => {
    const clientId = clientIds.get(row.uen) ?? null;
    return {
      uen: row.uen,
      entityName: row.entityName,
      entityType: row.entityType.charAt(0).toUpperCase() + row.entityType.slice(1).toLowerCase(),
      entityStatus: row.entityStatus,
      registrationIncorporateDate: row.registrationIncorporateDate,
      primarySsic: [row.primarySsicCode, row.primarySsicDescription].filter(Boolean).join(" "),
      action: clientId ? (
        <ButtonLink href={"/companies/" + clientId} size="sm">
          Open client
        </ButtonLink>
      ) : (
        <AddAsProspectButton
          uen={row.uen}
          name={row.entityName}
          entityType={row.entityType}
          companyTypeDescription={row.companyTypeDescription}
        />
      ),
    };
  });
  const sync = describeAcraSync(syncState);
  return (
    <>
      <PageHead
        title="ACRA records"
        subtitle={"A local copy of ACRA entity data, used by the company name check and BizFile review · " + sync.charAt(0).toLowerCase() + sync.slice(1)}
        actions={
          <>
            <DeferredControl label="Sync now" connector="ACRA" />
            <DeferredControl label="Export CSV" />
          </>
        }
      />
      <section className="card">
        <AcraTable
          rows={rows}
          search={<InlineSearch placeholder="Search entity name or UEN" />}
          emptyText={query ? "No ACRA entities match" : "No ACRA entities yet"}
          emptyHint={query ? "Try part of the name or the first digits of the UEN." : "They appear here once the ACRA collection has been synced."}
        />
      </section>
    </>
  );
}
