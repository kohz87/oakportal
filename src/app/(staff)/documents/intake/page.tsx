import type { Metadata } from "next";
import { EmptyState, PageHead } from "@/components/ui";
import { VaultRequestButton } from "../vault/_components/VaultRequestButton";
import { requireCtx } from "@/lib/auth/require-ctx";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { listLinkOptions } from "@/server/intake/list-link-options";
import { listIntakeItems } from "@/server/intake/list-intake-items";
import { parseIntakeKindParam } from "@/server/intake/parse-intake-kind-param";
import { hasPermission } from "@/lib/permissions/has-permission";
import { readPage } from "@/lib/url/read-page";
import { loadVaultStatusCounts } from "@/server/vault/load-vault-status-counts";
import { VaultReviewLink } from "./_components/VaultReviewLink";
import { IntakeDetail } from "./_components/IntakeDetail";
import { IntakeList } from "./_components/IntakeList";
import { IntakeSourceChips } from "./_components/IntakeSourceChips";

export const metadata: Metadata = { title: "Intake inbox · Oakportal" };

const PAGE_SIZE = 50;

interface IntakePageProps {
  searchParams: Promise<{ source?: string; item?: string; page?: string | string[] }>;
}

// The intake inbox: pending items from every source, with each change accepted or rejected before anything is applied.
export default async function Page({ searchParams }: IntakePageProps) {
  const ctx = await requireCtx();
  const params = await searchParams;
  const source = parseIntakeKindParam(params.source);
  // With no ?page=, a link to one item (?item=) opens the page that holds it; a page past the end reads the last page.
  const list = await listIntakeItems(ctx, { kind: source, limit: PAGE_SIZE, page: params.page === undefined ? undefined : readPage(params.page), focusId: params.item || undefined });
  const selectedId = params.item ?? list.items[0]?.id ?? null;
  const detail = selectedId ? await getIntakeItem(ctx, { proposalId: selectedId }) : null;
  const needsLink = detail?.status === "PENDING" && (detail.needsCompany || detail.needsContact);
  const linkOptions = needsLink ? await listLinkOptions(ctx, {}) : undefined;
  // The data request button needs the company picker list; a role that may not read companies simply does not see it.
  const companies = await loadCompanyChoices(ctx);
  const canCreateCompany = await hasPermission(ctx, "companies", "create");
  // Vault files pending review live in the vault; a person who may not read it sees no link.
  const vaultReview = (await hasPermission(ctx, "vault", "read")) ? (await loadVaultStatusCounts(ctx).catch(() => null))?.review ?? 0 : 0;
  return (
    <>
      <PageHead
        title="Intake inbox"
        subtitle="Everything coming in from clients and agents, checked before it changes a record"
        actions={
          companies ? (
            <VaultRequestButton label="Request documents" companies={companies} />
          ) : null
        }
      />
      <VaultReviewLink count={vaultReview} />
      {list.capped ? <p className="foot-note">More items are waiting than can be counted here; the newest {list.counts.ALL.toLocaleString("en-SG")} are listed.</p> : null}
      {list.counts.ALL === 0 && detail === null ? (
        <section className="card">
          <EmptyState
            title="All caught up"
            description="Nothing is waiting for a decision. Form answers that update a company or contact, BizFiles, emails and agent proposals land here. Other form responses stay on their form, and vault files wait for review in the Document vault."
          />
        </section>
      ) : (
        <>
          <IntakeSourceChips counts={list.counts} active={source} />
          <div className="row">
            <IntakeList items={list.items} selectedId={detail?.id ?? null} source={source} page={list.page} pageSize={PAGE_SIZE} total={list.total} />
            <IntakeDetail item={detail} linkOptions={linkOptions} canCreateCompany={canCreateCompany} />
          </div>
        </>
      )}
    </>
  );
}
