import type { Metadata } from "next";
import { Card, DataTable, PageHead, Pill, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listCommunications } from "@/server/communication/list-communications";
import { listCompanies } from "@/server/companies/list-companies";
import { CommunicationFilters } from "./_components/CommunicationFilters";
import { LogCommunicationButton } from "./_components/LogCommunicationButton";
import { parseCommunicationFilters } from "./_lib/parse-communication-filters";
import { toCommunicationRows, type CommunicationRow } from "./_lib/to-communication-rows";

export const metadata: Metadata = { title: "Communication · Oakportal" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const COLUMNS: readonly DataColumn<CommunicationRow>[] = [
  { key: "companyName", label: "Company" },
  { key: "when", label: "Sent", width: "nowrap" },
  { key: "channel", label: "Channel" },
  {
    key: "direction",
    label: "Direction",
    render: (row) => <Pill tone={row.outbound ? "green" : "blue"}>{row.direction}</Pill>,
  },
  {
    key: "summary",
    label: "Summary",
    width: "grow",
    render: (row) =>
      row.subject ? (
        <>
          <b>{row.subject}</b>
          <br />
          {row.summary}
        </>
      ) : (
        row.summary
      ),
  },
];

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseCommunicationFilters(await searchParams);
  const ctx = await requireCtx();
  // Without companies:read the company list is not loaded, so the company filter, the company select and the links are left out.
  const canReadCompanies = await hasPermission(ctx, "companies", "read");
  const [communications, companies] = await Promise.all([
    listCommunications(ctx, canReadCompanies ? filters : { ...filters, companyId: undefined }),
    canReadCompanies ? listCompanies(ctx, { limit: 500 }) : Promise.resolve(null),
  ]);
  const companyOptions = companies ? companies.rows.map((company) => ({ value: company.id, label: company.name })) : null;
  const names = new Map((companies?.rows ?? []).map((company) => [company.id, company.name] as const));
  const rows = toCommunicationRows(communications, names);

  return (
    <>
      <PageHead
        breadcrumb="Clients"
        title="Communication"
        subtitle="Emails, calls, meetings and notes logged against companies"
        actions={companyOptions ? <LogCommunicationButton companies={companyOptions} /> : undefined}
      />
      <Card title="Communications" subtitle={String(rows.length) + " shown"}>
        <CommunicationFilters companies={companyOptions ?? undefined} filters={filters} />
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.id}
          rowHref={canReadCompanies ? (row) => "/companies/" + row.companyId : undefined}
          emptyText="No communication logged yet"
          emptyHint="Log a call, meeting, note or email against a company."
        />
      </Card>
    </>
  );
}
