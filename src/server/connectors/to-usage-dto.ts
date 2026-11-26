import type { ConnectorUsageLog } from "@/generated/prisma/client";
import type { ConnectorUsageDto } from "./connector-dto";

export interface UsageConnectorInfo {
  name: string;
  type: ConnectorUsageDto["connectorType"];
}

// One usage row for the browser. The error message is always one of the fixed texts the services write.
export function toUsageDto(row: ConnectorUsageLog, connector: UsageConnectorInfo | undefined): ConnectorUsageDto {
  return {
    id: row.id,
    connectorId: row.connectorId,
    connectorName: connector?.name ?? "Removed connector",
    connectorType: connector?.type ?? null,
    model: row.model,
    provider: row.provider,
    operation: row.operation,
    success: row.success,
    totalTokens: row.totalTokens,
    costCents: row.costCents,
    latencyMs: row.latencyMs,
    errorMessage: row.errorMessage,
    createdAt: row.createdAt.toISOString(),
  };
}
