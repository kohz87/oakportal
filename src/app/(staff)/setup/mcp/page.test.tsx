import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/server/mcp/list-tool-settings", () => ({ listToolSettings: async () => [] }));
vi.mock("@/server/mcp/list-agent-tokens", () => ({ listAgentTokens: async () => [] }));
vi.mock("@/server/mcp/get-score-connection", () => ({ getScoreConnection: async () => null }));
vi.mock("@/server/score/list-score-triggers", () => ({ listScoreTriggers: async () => [] }));
vi.mock("@/server/audit-log/count-audit-stats", () => ({ countAuditStats: async () => ({ mcp: 2 }) }));
vi.mock("../../_shared/load-tab-counts", () => ({ loadTabCounts: async () => ({ mcp: 0 }) }));
vi.mock("./_lib/token-rows", () => ({ tokenRows: () => [{ canRevoke: true }] }));
vi.mock("./_components/ConnectedAgentsCard", () => ({ ConnectedAgentsCard: () => null }));
vi.mock("./_components/McpServerHero", () => ({ McpServerHero: () => null }));
vi.mock("./_components/NewAgentTokenButton", () => ({ NewAgentTokenButton: () => null }));
vi.mock("./_components/ScoreHeadControl", () => ({ ScoreHeadControl: () => null }));
vi.mock("./_components/ScoreTemplatesCard", () => ({ ScoreTemplatesCard: () => null }));
vi.mock("./_components/ScoreTriggersCard", () => ({ ScoreTriggersCard: () => null }));
vi.mock("./_components/ToolToggleList", () => ({ ToolToggleList: () => null }));

describe("MCP setup page", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-12T02:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function render() {
    return renderToStaticMarkup(await Page());
  }

  // The href of the tile whose label is given: the anchor that opens just before the label.
  function tileHref(html: string, label: string): string | undefined {
    const at = html.indexOf(label);
    if (at < 0) return undefined;
    const open = html.lastIndexOf("<a", at);
    return /href="([^"]*)"/.exec(html.slice(open, at))?.[1];
  }

  it("says tools under Acts directly run without approval", async () => {
    const html = await render();
    expect(html).not.toContain("always wait");
    expect(html).toContain("Acts directly");
  });

  it("links the tool calls tile to today's MCP audit entries", async () => {
    const href = tileHref(await render(), "Tool calls today");
    expect(href).toContain("channel=MCP");
    expect(href).toContain("from=2026-12-12");
    expect(href).toContain("to=2026-12-12");
    expect(href).toContain("&amp;");
  });

  it("says one agent is connected, without 'Across'", async () => {
    const html = await render();
    expect(html).toContain("1 agent connected");
    expect(html).not.toContain("Across");
  });
});
