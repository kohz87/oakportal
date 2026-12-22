import { DataTable, Pager, type DataColumn } from "@/components/ui";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import { withSortParams } from "@/lib/sort/with-sort-params";
import type { SortState } from "@/lib/sort/sort-types";
import { providerLabel } from "@/server/coa/provider-label";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import type { MappingDto } from "@/server/coa/to-mapping-dto";
import { AddMappingButton } from "./AddMappingButton";
import { MappingRowActions } from "./MappingRowActions";

export interface MappingsPanelProps {
  mappings: readonly MappingDto[];
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
  /** The table's order now (from the address). */
  sort?: SortState;
  /** The page of the table, from 1. */
  page?: number;
  /** True when the list was cut at the most the page reads. */
  cut?: boolean;
}

export const MAPPINGS_PAGE_SIZE = 50;
const MAPPINGS_HREF = "/money/coa?mappings=1";

type MappingRow = {
  id: string;
  account: string;
  company: string;
  system: string;
  externalCode: string;
  externalName: string;
  status: string;
  mapping: MappingDto;
};

// Mappings from accounts to the codes of each accounting system, one row per company and system.
export function MappingsPanel({ mappings, accounts, companies, sort, page = 1, cut = false }: MappingsPanelProps) {
  const accountById = new Map(accounts.map((row) => [row.id, row]));
  const companyById = new Map(companies.map((row) => [row.id, row.name]));
  const rows: MappingRow[] = mappings.map((mapping) => {
    const account = accountById.get(mapping.accountId);
    return {
      id: mapping.id,
      account: account ? account.code + " " + account.name : "Removed account",
      company: companyById.get(mapping.companyId) ?? "Removed company",
      system: providerLabel(mapping.provider),
      externalCode: mapping.externalCode ?? "",
      externalName: mapping.externalName ?? "",
      status: mapping.syncStatus ?? (mapping.lastSyncedAt ? "Synced" : "Not synced"),
      mapping,
    };
  });
  // The whole list is put in order first, then cut into pages, so a column sort covers every page.
  const pageRows = paginateRows(sortRows(rows, sort, (row, key) => (row as Record<string, unknown>)[key]), page, MAPPINGS_PAGE_SIZE);
  const columns: DataColumn<MappingRow>[] = [
    { key: "account", label: "Account", render: (row) => <b>{row.account}</b> },
    { key: "company", label: "Company" },
    { key: "system", label: "System", width: "nowrap" },
    { key: "externalCode", label: "Code in the accounting system", numeric: true },
    { key: "externalName", label: "Name in the accounting system" },
    { key: "status", label: "Sync", width: "nowrap" },
  ];
  return (
    <section id="mappings" className="card">
      <div className="card-h">
        <div className="stack">
          <h2>Accounting system mappings</h2>
          <span className="s">Each account&apos;s code in Xero, QuickBooks, MYOB or Sage, per company</span>
        </div>
        <AddMappingButton accounts={accounts} companies={companies} />
      </div>
      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        sort={{ current: sort, baseHref: MAPPINGS_HREF, presorted: true }}
        rowActions={(row) => <MappingRowActions mapping={row.mapping} accounts={accounts} companies={companies} />}
        emptyText="No mappings yet"
        emptyHint="Map an account to the code your accounting system uses."
      />
      <Pager page={page} pageSize={MAPPINGS_PAGE_SIZE} total={rows.length} more={cut} baseHref={withSortParams(MAPPINGS_HREF, sort)} noun={["mapping", "mappings"]} label="Mapping pages" />
      {cut ? <p className="foot-note">Showing the first {mappings.length.toLocaleString("en-SG")} mappings.</p> : null}
    </section>
  );
}
