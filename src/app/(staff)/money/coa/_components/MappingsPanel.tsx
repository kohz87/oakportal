import { DataTable, type DataColumn } from "@/components/ui";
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
}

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
export function MappingsPanel({ mappings, accounts, companies, sort }: MappingsPanelProps) {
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
        rows={rows}
        rowKey={(row) => row.id}
        sort={{ current: sort, baseHref: "/money/coa?mappings=1" }}
        rowActions={(row) => <MappingRowActions mapping={row.mapping} accounts={accounts} companies={companies} />}
        emptyText="No mappings yet"
        emptyHint="Map an account to the code your accounting system uses."
      />
    </section>
  );
}
