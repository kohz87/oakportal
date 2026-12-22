import type { Metadata } from "next";
import { headers } from "next/headers";
import { ButtonLink, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { clampPage } from "@/lib/sort/clamp-page";
import { readPage } from "@/lib/url/read-page";
import { signInRedirectUri } from "@/server/auth/microsoft/sign-in-redirect-uri";
import { loadSystemNotices } from "@/server/home/load-system-notices";
import { SystemNoticeStrip } from "../../_shared/SystemNoticeStrip";
import { listConnectors } from "@/server/connectors/list-connectors";
import { countConnectorUsage } from "@/server/connectors/count-connector-usage";
import { listConnectorUsage } from "@/server/connectors/list-connector-usage";
import { ConnectorDrawer } from "./_components/ConnectorDrawer";
import { ConnectorGroups } from "./_components/ConnectorGroups";
import { ConnectorUsageCard } from "./_components/ConnectorUsageCard";
import { readConnectorSearch } from "./_lib/read-connector-search";

export const metadata: Metadata = { title: "Connectors · Oakportal" };

const USAGE_PAGE_SIZE = 50;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// External services for AI, email, Microsoft 365, rates, screening and accounting. Secrets are never shown.
export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const search = readConnectorSearch(params);
  const ctx = await requireCtx();
  const notices = await loadSystemNotices(ctx).catch(() => []);
  const usageTotal = search.tab === "usage" ? await countConnectorUsage(ctx) : 0;
  const usagePage = clampPage(readPage(params.page), usageTotal, USAGE_PAGE_SIZE);
  const [connectors, usage] = await Promise.all([
    listConnectors(ctx),
    search.tab === "usage" ? listConnectorUsage(ctx, { page: usagePage, limit: USAGE_PAGE_SIZE }) : Promise.resolve([]),
  ]);
  const editing = search.editing ? (connectors.find((connector) => connector.id === search.editing) ?? null) : null;
  const drawerOpen = editing !== null || search.isNew;
  return (
    <>
      <PageHead
        title="Connectors"
        subtitle="External services for AI, storage, email and accounting"
        actions={
          <>
            {search.tab === "usage" ? <ButtonLink href="/setup/connectors">Back to connectors</ButtonLink> : null}
            <ButtonLink href="/setup/connectors?new=1" variant="primary" icon="plus">
              Add connector
            </ButtonLink>
          </>
        }
      />
      <SystemNoticeStrip notices={notices} workspaceId={ctx.workspaceId} />
      {search.tab === "usage" ? (
        <>
          <ConnectorUsageCard rows={usage} />
          <Pager page={usagePage} pageSize={USAGE_PAGE_SIZE} total={usageTotal} baseHref="/setup/connectors?tab=usage" noun={["row", "rows"]} label="Usage log pages" />
        </>
      ) : (
        <ConnectorGroups connectors={connectors} />
      )}
      {drawerOpen ? (
        <ConnectorDrawer
          key={editing?.id ?? "new-" + search.newType}
          connector={editing}
          newType={search.newType}
          closeHref="/setup/connectors"
          redirectUri={signInRedirectUri(await headers())}
        />
      ) : null}
    </>
  );
}
