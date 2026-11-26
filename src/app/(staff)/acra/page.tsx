import type { Metadata } from "next";
import { Button, ButtonLink, Card, DataTable, PageHead, SearchBox, StatusPill, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { findClientCompanyIds } from "@/server/acra/find-client-company-ids";
import { getAcraSyncState } from "@/server/acra/get-acra-sync-state";
import { searchAcraEntities } from "@/server/acra/search-acra-entities";
import { AddAsProspectButton } from "./_components/AddAsProspectButton";
import { describeAcraSync } from "./_lib/describe-acra-sync";
import { formatAcraDate } from "./_lib/format-acra-date";

export const metadata: Metadata = { title: "ACRA records · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type AcraRow = Awaited<ReturnType<typeof searchAcraEntities>>[number] & { id: string; clientCompanyId: string | null };

const COLUMNS: readonly DataColumn<AcraRow>[] = [
  { key: "uen", label: "UEN" },
  { key: "entityName", label: "Entity name", render: (row) => <b>{row.entityName}</b> },
  { key: "entityType", label: "Type" },
  { key: "entityStatus", label: "Status", render: (row) => <StatusPill status={row.entityStatus} /> },
  { key: "registrationIncorporateDate", label: "Incorporated", render: (row) => formatAcraDate(row.registrationIncorporateDate) || "—" },
  {
    key: "id",
    label: "",
    render: (row) =>
      row.clientCompanyId ? (
        <ButtonLink href={"/companies/" + row.clientCompanyId} size="sm">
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
  },
];

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const queryValue = Array.isArray(raw.q) ? raw.q[0] : raw.q;
  const query = (queryValue ?? "").trim();
  const searching = query.length >= 2 && query.length <= 100;
  const ctx = await requireCtx();
  const syncState = await getAcraSyncState(ctx);
  const found = searching ? await searchAcraEntities(ctx, { query }) : [];
  const clientIds = await findClientCompanyIds(ctx, found.map((row) => row.uen));
  const rows: AcraRow[] = found.map((row) => ({ ...row, id: row.uen, clientCompanyId: clientIds.get(row.uen) ?? null }));

  return (
    <>
      <PageHead
        breadcrumb="Clients"
        title="ACRA records"
        subtitle={describeAcraSync(syncState)}
        actions={
          <>
            <span className="crumb">ACRA sync isn&apos;t set up yet</span>
            <Button disabled>Sync now</Button>
          </>
        }
      />
      <Card
        title="Entities"
        subtitle={searching ? String(rows.length) + " matches" : undefined}
      >
        <form method="get" className="tools" role="search">
          <SearchBox name="q" placeholder="Search entity name or UEN" defaultValue={query} />
          <Button type="submit">Search</Button>
        </form>
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.uen}
          emptyText={searching ? "No ACRA entities match" : "Search to see ACRA entities"}
          emptyHint={searching ? "Try part of the name or the first digits of the UEN." : "Type at least 2 characters."}
        />
      </Card>
    </>
  );
}
