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
import { loadVaultStatusCounts } from "@/server/vault/load-vault-status-counts";
import { VaultReviewLink } from "./_components/VaultReviewLink";
import { IntakeDetail } from "./_components/IntakeDetail";
import { IntakeList } from "./_components/IntakeList";
import { IntakeSourceChips } from "./_components/IntakeSourceChips";

export const metadata: Metadata = { title: "Intake inbox · Oakportal" };

interface IntakePageProps {
  searchParams: Promise<{ source?: string; item?: string }>;
}

// The intake inbox: pending items from every source, with each change accepted or rejected before anything is applied.
export default async function Page({ searchParams }: IntakePageProps) {
  const ctx = await requireCtx();
  const params = await searchParams;
  const source = parseIntakeKindParam(params.source);
  const list = await listIntakeItems(ctx, { kind: source });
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
      {list.counts.ALL === 0 ? (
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
            <IntakeList items={list.items} selectedId={detail?.id ?? null} source={source} />
            <IntakeDetail item={detail} linkOptions={linkOptions} canCreateCompany={canCreateCompany} />
          </div>
        </>
      )}
    </>
  );
}
