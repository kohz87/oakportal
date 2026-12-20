import type { Ctx } from "@/lib/ctx/types";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";

// The API key of the workspace's enabled ACRA connector, or null when there is none (the sync then runs without a key, more slowly).
// The key is read here and kept in memory only; it is never logged or put in an error.
export async function loadAcraApiKey(ctx: Ctx): Promise<string | null> {
  const { connector } = await findConnectorInUse(ctx, "ACRA");
  if (!connector) return null;
  const config = readConnectorConfig(connector.id, connector.configEncrypted);
  const apiKey = typeof config.apiKey === "string" ? config.apiKey.trim() : "";
  return apiKey || null;
}
