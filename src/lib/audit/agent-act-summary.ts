import type { Ctx } from "@/lib/ctx/types";

// The audit summary says when a change was made by an agent acting directly. The literal repeats SCORE_TOKEN_NAME because
// src/lib must not import from src/server; a test keeps the two equal.
const SCORE_NAME = "Score connection";

export function agentActSummary(ctx: Ctx, summary: string): string {
  if (!ctx.agentAct) return summary;
  const name = (ctx.actorName ?? "agent").replace(/ \(agent\)$/, "");
  return (name === SCORE_NAME ? "Via Score: " : "By agent " + name + ": ") + summary;
}
