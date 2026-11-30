import { describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { SCORE_TOKEN_NAME } from "@/server/mcp/score-token-name";
import { agentActSummary } from "./agent-act-summary";

const ctx: Ctx = { userId: "user-1", workspaceId: "ws-1", roleId: null, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)" };

describe("agentActSummary", () => {
  it("leaves the summary alone when the ctx is not an act ctx", () => {
    expect(agentActSummary(ctx, "Marked 2 billed")).toBe("Marked 2 billed");
  });

  it("names the token for an act ctx", () => {
    expect(agentActSummary({ ...ctx, agentAct: "mark_occurrences_billed" }, "Marked 2 billed")).toBe("By agent Desk helper: Marked 2 billed");
  });

  it("says Via Score for the Score token, whose name matches SCORE_TOKEN_NAME", () => {
    const score = { ...ctx, agentAct: "send_client_email", actorName: SCORE_TOKEN_NAME + " (agent)" };
    expect(agentActSummary(score, "Emailed 1 contact")).toBe("Via Score: Emailed 1 contact");
  });
});
