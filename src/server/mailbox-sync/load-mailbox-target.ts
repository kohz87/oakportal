import type { Ctx } from "@/lib/ctx/types";
import { pickMicrosoft365Connector } from "@/server/connectors/pick-microsoft-365-connector";
import { microsoft365ValuesSchema } from "@/server/connectors/microsoft-365-values-schema";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import type { MailboxTarget } from "./mailbox-target";

// The workspace's Microsoft 365 connector as a sync target, or null when the connector is not enabled, "Read email" is off or no mailbox is
// set. Settings that do not read give null (the sync then has nothing to do).
export async function loadMailboxTarget(ctx: Ctx): Promise<MailboxTarget | null> {
  const row = await pickMicrosoft365Connector(ctx);
  if (!row) return null;
  const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
  if (!parsed.success || !parsed.data.syncMail || parsed.data.mailbox === "") return null;
  const { tenantId, clientId, clientSecret, mailbox, lookbackDays } = parsed.data;
  return { connectorId: row.id, mailbox, lookbackDays, credentials: { tenantId, clientId, clientSecret } };
}
