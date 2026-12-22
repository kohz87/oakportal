import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, EmptyState, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { readPage } from "@/lib/url/read-page";
import { listDuplicatePairs } from "@/server/contacts/list-duplicate-pairs";
import { DuplicatePairRow } from "./_components/DuplicatePairRow";

export const metadata: Metadata = { title: "Review duplicates · Oakportal" };

const PAGE_SIZE = 50;

// Every open duplicate pair, 50 to a page (the list is worked out whole, so the page is cut here).
export default async function Page({ searchParams }: { searchParams?: Promise<{ page?: string | string[] }> }) {
  const page = readPage((await searchParams)?.page);
  const ctx = await requireCtx();
  const [pairs, canMerge] = await Promise.all([listDuplicatePairs(ctx), hasPermission(ctx, "contacts", "delete")]);
  const subtitle = pairs.length === 1 ? "1 possible duplicate" : pairs.length + " possible duplicates";
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/contacts">Contacts</Link>}
        title="Review duplicates"
        subtitle={subtitle}
        actions={<ButtonLink href="/contacts">Back to contacts</ButtonLink>}
      />
      <section className="card" aria-label="Possible duplicates">
        {pairs.length === 0 ? (
          <EmptyState
            title="No open duplicates"
            description="Pairs you ruled out come back here when either record changes."
          />
        ) : (
          <div className="list">
            {paginateRows(pairs, page, PAGE_SIZE).map((pair) => (
              <DuplicatePairRow key={pair.leftContactId + "|" + pair.rightContactId} pair={pair} canMerge={canMerge} />
            ))}
          </div>
        )}
        <Pager page={page} pageSize={PAGE_SIZE} total={pairs.length} baseHref="/contacts/duplicates" noun={["possible duplicate", "possible duplicates"]} />
      </section>
    </>
  );
}
