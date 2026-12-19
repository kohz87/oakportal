import { chooseEnabledConnector } from "@/server/connectors/choose-enabled-connector";
import type { ConnectorDto } from "@/server/connectors/connector-dto";

// The connector of one group that the features use, for the "In use" pill on the Setup page: the same rule as the features (the default,
// else the only enabled one). needsDefault is true when several are enabled and none is the default.
export function connectorInUse(connectors: readonly ConnectorDto[]): { inUseId: string | null; needsDefault: boolean } {
  const enabled = connectors.filter((connector) => connector.status === "ENABLED");
  const inUseId = chooseEnabledConnector(enabled)?.id ?? null;
  return { inUseId, needsDefault: inUseId === null && enabled.length > 1 };
}
