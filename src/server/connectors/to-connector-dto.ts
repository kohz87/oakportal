import type { Connector } from "@/generated/prisma/client";
import { connectorDisplayName } from "./connector-display-name";
import { PROVIDER_NAMES } from "./provider-labels";
import type { ConnectorDto } from "./connector-dto";
import { redactConnectorConfig } from "./redact-connector-config";
import { readConnectorConfig } from "./read-connector-config";

// Builds the browser-safe view of a connector row. The model ids come from ConnectorModelConfig.
export function toConnectorDto(row: Connector, modelIds: readonly string[]): ConnectorDto {
  const config = readConnectorConfig(row.id, row.configEncrypted);
  const redacted = redactConnectorConfig(row.type, config);
  return {
    id: row.id,
    type: row.type,
    name: connectorDisplayName(row.name),
    provider: row.provider,
    providerLabel: PROVIDER_NAMES[row.provider] ?? row.provider,
    isDefault: row.isDefault,
    status: row.status,
    calls: row.calls,
    lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
    lastTestedAt: row.lastTestedAt ? row.lastTestedAt.toISOString() : null,
    lastTestStatus: row.lastTestStatus,
    lastTestMessage: row.lastTestMessage,
    values: redacted.values,
    secretsSet: redacted.secretsSet,
    modelIds: [...modelIds],
  };
}
