import type { Metadata } from "next";
import { EmptyState, PageHead } from "@/components/ui";
import { VaultRequestButton } from "../vault/_components/VaultRequestButton";
import { listVaultCompanyOptions } from "@/server/vault/list-vault-company-options";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { listLinkOptions } from "@/server/intake/list-link-options";
import { listIntakeItems } from "@/server/intake/list-intake-items";
import { parseIntakeKindParam } from "@/server/intake/parse-intake-kind-param";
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
  // The data request button needs the vault company list; a role without vault access simply does not see it.
  const companies = await listVaultCompanyOptions(ctx).catch(() => null);
  return (
    <>
      <PageHead
        title="Intake inbox"
        subtitle="Everything coming in from clients and agents, checked before it changes a record"
        actions={
          companies ? (
            <VaultRequestButton label="Send a data request" companies={companies.map((company) => ({ value: company.id, label: company.name }))} />
          ) : null
        }
      />
      {list.counts.ALL === 0 ? (
        <section className="card">
          <EmptyState
            title="All caught up"
            description="New form answers, BizFiles, emails and agent proposals land here."
          />
        </section>
      ) : (
        <>
          <IntakeSourceChips counts={list.counts} active={source} />
          <div className="row">
            <IntakeList items={list.items} selectedId={detail?.id ?? null} source={source} />
            <IntakeDetail item={detail} linkOptions={linkOptions} />
          </div>
        </>
      )}
    </>
  );
}
