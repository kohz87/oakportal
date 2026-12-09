import type { Metadata } from "next";
import { headers } from "next/headers";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { signInRedirectUri } from "@/server/auth/microsoft/sign-in-redirect-uri";
import { loadSystemNotices } from "@/server/home/load-system-notices";
import { SystemNoticeStrip } from "../../_shared/SystemNoticeStrip";
import { listConnectors } from "@/server/connectors/list-connectors";
import { listConnectorUsage } from "@/server/connectors/list-connector-usage";
import { ConnectorDrawer } from "./_components/ConnectorDrawer";
import { ConnectorGroups } from "./_components/ConnectorGroups";
import { ConnectorUsageCard } from "./_components/ConnectorUsageCard";
import { readConnectorSearch } from "./_lib/read-connector-search";

export const metadata: Metadata = { title: "Connectors · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// External services for AI, email, Microsoft 365, rates, screening and accounting. Secrets are never shown.
export default async function Page({ searchParams }: PageProps) {
  const search = readConnectorSearch(await searchParams);
  const ctx = await requireCtx();
  const notices = await loadSystemNotices(ctx).catch(() => []);
  const [connectors, usage] = await Promise.all([
    listConnectors(ctx),
    search.tab === "usage" ? listConnectorUsage(ctx) : Promise.resolve([]),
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
        <ConnectorUsageCard rows={usage} />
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
