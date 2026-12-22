import type { Ctx } from "@/lib/ctx/types";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { AI_MAKE_DEFAULT_HERE, AI_NEEDS_DEFAULT_TEXT } from "@/lib/ai/ai-needs-default-text";

// Problems with the AI connector an AI review needs. Reads the connector row only; its settings are never decrypted here.
export async function problemsForAiConnector(ctx: Ctx): Promise<string[]> {
  const { connector, needsDefault } = await findConnectorInUse(ctx, "AI");
  if (needsDefault) return [AI_NEEDS_DEFAULT_TEXT + " " + AI_MAKE_DEFAULT_HERE];
  if (!connector) return ["No AI connector is set up yet. Add one in Setup › Connectors."];
  return [];
}
