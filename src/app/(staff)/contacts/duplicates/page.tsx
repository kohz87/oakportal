import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listDuplicatePairs } from "@/server/contacts/list-duplicate-pairs";
import { DuplicatePairRow } from "./_components/DuplicatePairRow";

export const metadata: Metadata = { title: "Review duplicates · Oakportal" };

export default async function Page() {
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
            {pairs.map((pair) => (
              <DuplicatePairRow key={pair.leftContactId + "|" + pair.rightContactId} pair={pair} canMerge={canMerge} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
