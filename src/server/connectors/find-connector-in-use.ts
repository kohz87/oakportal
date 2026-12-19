import type { Connector, ConnectorType } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { chooseEnabledConnector } from "./choose-enabled-connector";

// The enabled connector of one type that the features use (see chooseEnabledConnector). needsDefault is true when several are enabled
// and none is the default, so the caller can say which one to make the default. No permission check here: callers make their own.
// Never decrypts a connector's settings.
export async function findConnectorInUse(ctx: Ctx, type: ConnectorType): Promise<{ connector: Connector | null; needsDefault: boolean }> {
  const rows = await getScopedDb(ctx).connector.findMany({ where: { type, status: "ENABLED" }, orderBy: { createdAt: "asc" } });
  const connector = chooseEnabledConnector(rows);
  return { connector, needsDefault: connector === null && rows.length > 1 };
}
