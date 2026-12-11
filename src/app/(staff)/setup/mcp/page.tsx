import type { Metadata } from "next";
import { Card, EmptyState, PageHead, Stat } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { countAuditStats } from "@/server/audit-log/count-audit-stats";
import { getScoreConnection } from "@/server/mcp/get-score-connection";
import { listAgentTokens } from "@/server/mcp/list-agent-tokens";
import { listToolSettings } from "@/server/mcp/list-tool-settings";
import { listScoreTriggers } from "@/server/score/list-score-triggers";
import { loadTabCounts } from "../../_shared/load-tab-counts";
import { ConnectedAgentsCard } from "./_components/ConnectedAgentsCard";
import { McpServerHero } from "./_components/McpServerHero";
import { NewAgentTokenButton } from "./_components/NewAgentTokenButton";
import { ScoreHeadControl } from "./_components/ScoreHeadControl";
import { ScoreTemplatesCard } from "./_components/ScoreTemplatesCard";
import { ScoreTriggersCard } from "./_components/ScoreTriggersCard";
import { ToolToggleList } from "./_components/ToolToggleList";
import { tokenRows } from "./_lib/token-rows";
import { auditTileHref } from "../audit/_lib/audit-tile-href";

export const metadata: Metadata = { title: "MCP and agents · Oakportal" };

// MCP and agents: the server address, today's calls and approvals waiting, the connected agents, the tools agents
// may use, and the Score triggers.
export default async function Page() {
  const ctx = await requireCtx();
  let tools: Awaited<ReturnType<typeof listToolSettings>>;
  let tokens: Awaited<ReturnType<typeof listAgentTokens>>;
  let connection: Awaited<ReturnType<typeof getScoreConnection>>;
  let triggers: Awaited<ReturnType<typeof listScoreTriggers>>;
  try {
    [tools, tokens, connection, triggers] = await Promise.all([
      listToolSettings(ctx),
      listAgentTokens(ctx),
      getScoreConnection(ctx),
      listScoreTriggers(ctx),
    ]);
  } catch (err) {
    if (err instanceof PermissionError) return <EmptyState title="You cannot view MCP and agents." />;
    throw err;
  }
  const now = new Date();
  const rows = tokenRows(tokens, now, connection?.token?.id ?? null);
  const activeAgents = rows.filter((row) => row.canRevoke).length;
  const enabledTools = tools.filter((tool) => tool.enabled).map((tool) => ({ name: tool.name, title: tool.title }));
  const connected = connection?.status === "CONNECTED";
  const todayStart = new Date(singaporeDayKey(now) + "T00:00:00+08:00");
  const [stats, counts] = await Promise.all([
    countAuditStats(ctx, todayStart).catch(() => ({ mcp: 0 })),
    loadTabCounts(ctx),
  ]);
  return (
    <>
      <PageHead
        title="MCP and agents"
        subtitle="AI agents read and work with Oakportal data through the Model Context Protocol, with the permissions of the person who connects them"
        actions={
          <>
            <ScoreHeadControl
              connected={connected}
              baseUrl={connection?.baseUrl ?? null}
              connectedAt={connection?.connectedAt ?? null}
              tokenPrefix={connection?.token?.tokenPrefix ?? null}
            />
            <NewAgentTokenButton tools={enabledTools} />
          </>
        }
      />
      <div className="row mcp-top">
        <McpServerHero />
        <Stat
          label="Tool calls today"
          value={stats.mcp}
          sub={activeAgents + (activeAgents === 1 ? " agent connected" : " agents connected")}
          href={auditTileHref({ channel: "MCP", to: singaporeDayKey(now) }, todayStart)}
        />
        <Stat
          label="Waiting for approval"
          value={counts.mcp}
          tone="violet"
          sub="In the intake inbox"
          href="/documents/intake"
        />
      </div>
      <ConnectedAgentsCard rows={rows} />
      <div className="grid min-420">
        <Card title="Tools agents can use" subtitle="Proposals wait for a person to approve. Tools under Acts directly run without approval and start switched off">
          <ToolToggleList tools={tools} />
        </Card>
        <div className="stack">
          <ScoreTriggersCard triggers={triggers} />
          <ScoreTemplatesCard />
        </div>
      </div>
    </>
  );
}
