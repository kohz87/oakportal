import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, EmptyClear, InlineSearch, PageHead, describeEmpty } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { readSort } from "@/lib/sort/read-sort";
import { firstParam } from "@/lib/url/first-param";
import { readPage } from "@/lib/url/read-page";
import { listAccounts } from "@/server/coa/list-accounts";
import { listCompanyOptions } from "@/server/coa/list-company-options";
import { listMappings } from "@/server/coa/list-mappings";
import { AccountTree } from "./_components/AccountTree";
import { AddAccountButton } from "./_components/AddAccountButton";
import { MappingsPanel } from "./_components/MappingsPanel";
import { MAPPING_SORT_KEYS } from "./_lib/mapping-sort-keys";
import { filterAccountsBySearch } from "./_lib/filter-accounts-by-search";
import { groupAccountsByHeading } from "./_lib/group-accounts";
import { loadCompanyNames } from "../../_shared/load-company-names";

export const metadata: Metadata = { title: "Chart of accounts · Oakportal" };

// The chart of accounts: one accordion row per heading account (each with its own rename pen) with a search box over the codes and names. The page
// button switches to the accounting-system mappings, which then take the place of the chart.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const showMappings = params.mappings === "1";
  const q = firstParam(params.q)?.trim().slice(0, 100) ?? "";
  const ctx = await requireCtx();
  const [accounts, firstCompanies, { mappings, cut }] = await Promise.all([listAccounts(ctx), listCompanyOptions(ctx), listMappings(ctx)]);
  // Mapping rows name their company whoever it is; the pickers find any other company by typing.
  const mappedNames = await loadCompanyNames(ctx, mappings.map((mapping) => mapping.companyId));
  const known = new Set(firstCompanies.map((company) => company.id));
  const companies = [...firstCompanies, ...[...mappedNames].filter(([id]) => !known.has(id)).map(([id, name]) => ({ id, name }))];
  const shown = filterAccountsBySearch(accounts, q);
  const groups = groupAccountsByHeading(shown);
  const totalCounts = new Map(groupAccountsByHeading(accounts).map((group) => [group.root.id, group.count]));
  const empty = describeEmpty({ noun: "accounts", search: q, filters: [], firstRun: { title: "No accounts yet", hint: "Use Add account to start your chart of accounts." } });
  const sort = readSort(params, MAPPING_SORT_KEYS);
  return (
    <>
      <PageHead
        title="Chart of accounts"
        subtitle={showMappings ? "Showing the accounting system mappings instead of the accounts" : "System accounts and your own, with mapping for accounting systems"}
        actions={
          <>
            <AddAccountButton accounts={accounts} companies={companies} />
            <ButtonLink href={showMappings ? "/money/coa" : "/money/coa?mappings=1"}>
              {showMappings ? "Back to the chart of accounts" : "Accounting system mappings"}
            </ButtonLink>
          </>
        }
      />
      {showMappings ? (
        <MappingsPanel mappings={mappings} accounts={accounts} companies={companies} sort={sort} page={readPage(params.page)} cut={cut} />
      ) : (
        <section className="card stack">
          <Suspense fallback={null}>
            <InlineSearch maxLength={100} placeholder="Search by account code or name" />
          </Suspense>
          <AccountTree
            groups={groups}
            accounts={accounts}
            companies={companies}
            openAll={q !== ""}
            totalCounts={totalCounts}
            emptyTitle={empty.title}
            emptyHint={empty.hint}
            emptyAction={<EmptyClear empty={empty} href="/money/coa" />}
          />
        </section>
      )}
    </>
  );
}
