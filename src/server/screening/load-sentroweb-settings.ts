import type { Ctx } from "@/lib/ctx/types";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { screeningValuesSchema } from "@/server/connectors/provider-schemas";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import type { SentrowebSettings } from "./sentroweb/types";

// The address and sign-in of Sentroweb from Setup, Connectors, or null when it is not set up, switched off or not complete. For the server only: it holds the password.
export async function loadSentrowebSettings(ctx: Ctx): Promise<SentrowebSettings | null> {
  const { connector } = await findConnectorInUse(ctx, "SCREENING");
  if (!connector) return null;
  const parsed = screeningValuesSchema.safeParse(readConnectorConfig(connector.id, connector.configEncrypted));
  return parsed.success && parsed.data.password ? parsed.data : null;
}
