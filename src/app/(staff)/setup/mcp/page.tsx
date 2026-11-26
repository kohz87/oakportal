import type { Metadata } from "next";
import { Card, EmptyState, PageHead, Stat, StatRow } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { getScoreConnection } from "@/server/mcp/get-score-connection";
import { listAgentTokens } from "@/server/mcp/list-agent-tokens";
import { listToolSettings } from "@/server/mcp/list-tool-settings";
import { listScoreTriggers } from "@/server/score/list-score-triggers";
import { AgentTokensTable } from "./_components/AgentTokensTable";
import { NewAgentTokenButton } from "./_components/NewAgentTokenButton";
import { ScoreConnectionPanel } from "./_components/ScoreConnectionPanel";
import { ScoreTriggersCard } from "./_components/ScoreTriggersCard";
import { ToolToggleList } from "./_components/ToolToggleList";
import { GRID_MIN_420 } from "./_lib/grid-min-style";
import { tokenRows } from "./_lib/token-rows";

export const metadata: Metadata = { title: "MCP and agents · Oakportal" };

// MCP tools agents may use, agent tokens, and the Score connection.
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
  const rows = tokenRows(tokens, now);
  const enabledTools = tools.filter((tool) => tool.enabled).map((tool) => ({ name: tool.name, title: tool.title }));
  const connected = connection?.status === "CONNECTED";
  return (
    <>
      <PageHead
        breadcrumb="Setup · System"
        title="MCP and agents"
        subtitle="AI agents read and work with Oakportal data through the Model Context Protocol, with the permissions of the person who connects them"
        actions={<NewAgentTokenButton tools={enabledTools} />}
      />
      <StatRow min={200}>
        <Stat label="Tools switched on" value={enabledTools.length + " of " + tools.length} sub="Agents can only call these" />
        <Stat label="Active agent tokens" value={rows.filter((row) => row.canRevoke).length} sub="Revoke any you no longer use" />
        <Stat
          label="Score"
          value={connected ? "Connected" : "Not connected"}
          sub={connected ? "Its token lists the tools that are on" : "Connect it below"}
        />
      </StatRow>
      <div className="grid" style={GRID_MIN_420}>
        <Card title="Tools agents can use" subtitle="Write tools always wait for a person to approve">
          <ToolToggleList tools={tools} />
        </Card>
        <Card title="Score connection" subtitle="One Score team per workspace">
          <ScoreConnectionPanel
            connected={connected}
            baseUrl={connection?.baseUrl ?? null}
            connectedAt={connection?.connectedAt ?? null}
            tokenPrefix={connection?.token?.tokenPrefix ?? null}
          />
        </Card>
      </div>
      <ScoreTriggersCard triggers={triggers} />
      <Card title="Agent tokens" subtitle="A token is shown once, when it is made. Only its prefix stays visible.">
        <AgentTokensTable rows={rows} />
      </Card>
    </>
  );
}
