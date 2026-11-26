import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listAccounts } from "@/server/coa/list-accounts";
import { listCompanyOptions } from "@/server/coa/list-company-options";
import { listMappings } from "@/server/coa/list-mappings";
import { AccountTree } from "./_components/AccountTree";
import { AddAccountButton } from "./_components/AddAccountButton";
import { MappingsPanel } from "./_components/MappingsPanel";
import { groupAccountsByType } from "./_lib/group-accounts";

export const metadata: Metadata = { title: "Chart of accounts · Oakportal" };

// The chart of accounts: accounts grouped by type, then the accounting-system mappings.
export default async function Page() {
  const ctx = await requireCtx();
  const [accounts, companies, mappings] = await Promise.all([listAccounts(ctx), listCompanyOptions(ctx), listMappings(ctx)]);
  const groups = groupAccountsByType(accounts);
  return (
    <>
      <PageHead
        breadcrumb="Money"
        title="Chart of accounts"
        subtitle="System accounts and your own, with mapping for accounting systems"
        actions={<AddAccountButton accounts={accounts} companies={companies} />}
      />
      <section className="card">
        <AccountTree groups={groups} accounts={accounts} companies={companies} />
      </section>
      <MappingsPanel mappings={mappings} accounts={accounts} companies={companies} />
    </>
  );
}
