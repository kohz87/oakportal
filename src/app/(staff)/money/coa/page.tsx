import type { Metadata } from "next";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listAccounts } from "@/server/coa/list-accounts";
import { listCompanyOptions } from "@/server/coa/list-company-options";
import { listMappings } from "@/server/coa/list-mappings";
import { AccountTree } from "./_components/AccountTree";
import { AddAccountButton } from "./_components/AddAccountButton";
import { MappingsPanel } from "./_components/MappingsPanel";
import { groupAccountsByHeading } from "./_lib/group-accounts";
import { loadCompanyNames } from "../../_shared/load-company-names";

export const metadata: Metadata = { title: "Chart of accounts · Oakportal" };

// The chart of accounts: one accordion row per heading account (each with its own rename pen), then, from the page button, the accounting-system mappings.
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
            <ButtonLink href={showMappings ? "/money/coa" : "/money/coa?mappings=1#mappings"}>
              {showMappings ? "Hide accounting system mappings" : "Accounting system mappings"}
            </ButtonLink>
          </>
        }
      />
      <section className="card">
        <AccountTree groups={groups} accounts={accounts} companies={companies} />
      </section>
      {showMappings ? (
        <div id="mappings" className="registers-anchor">
          <MappingsPanel mappings={mappings} accounts={accounts} companies={companies} />
        </div>
      ) : null}
    </>
  );
}
