import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listAccounts } from "@/server/coa/list-accounts";
import { listCompanyOptions } from "@/server/coa/list-company-options";
import { listMappings } from "@/server/coa/list-mappings";
import { AccountTree } from "./_components/AccountTree";
import { AddAccountButton } from "./_components/AddAccountButton";
import { MappingsMenu } from "./_components/MappingsMenu";
import { MappingsPanel } from "./_components/MappingsPanel";
import { groupAccountsByHeading } from "./_lib/group-accounts";
import { loadCompanyNames } from "../../_shared/load-company-names";

export const metadata: Metadata = { title: "Chart of accounts · Oakportal" };

// The chart of accounts: one accordion row per heading account, then, from the More menu, the accounting-system mappings.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const showMappings = (await searchParams).mappings === "1";
  const ctx = await requireCtx();
  const [accounts, firstCompanies, mappings] = await Promise.all([listAccounts(ctx), listCompanyOptions(ctx), listMappings(ctx)]);
  // Mapping rows name their company whoever it is; the pickers find any other company by typing.
  const mappedNames = await loadCompanyNames(ctx, mappings.map((mapping) => mapping.companyId));
  const known = new Set(firstCompanies.map((company) => company.id));
  const companies = [...firstCompanies, ...[...mappedNames].filter(([id]) => !known.has(id)).map(([id, name]) => ({ id, name }))];
  const groups = groupAccountsByHeading(accounts);
  return (
    <>
      <PageHead
        title="Chart of accounts"
        subtitle="System accounts and your own, with mapping for accounting systems"
        actions={
          <>
            <AddAccountButton accounts={accounts} companies={companies} />
            <MappingsMenu shown={showMappings} headings={groups.map((group) => group.root)} accounts={accounts} companies={companies} />
          </>
        }
      />
      <section className="card">
        <AccountTree groups={groups} accounts={accounts} companies={companies} />
      </section>
      {showMappings ? <MappingsPanel mappings={mappings} accounts={accounts} companies={companies} /> : null}
    </>
  );
}
