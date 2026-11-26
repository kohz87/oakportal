import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { ConnectorDto } from "./connector-dto";
import { listConnectorModelIds } from "./list-connector-model-ids";
import { loadConnectorRow } from "./load-connector-row";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { connectorIdSchema } from "./schemas";
import { toConnectorDto } from "./to-connector-dto";

// One connector, redacted. Used by the configure drawer.
export async function getConnector(ctx: Ctx, input: unknown): Promise<ConnectorDto> {
  const { connectorId } = parseOrThrow(connectorIdSchema, input);
  await requirePermission(ctx, "connectors", "read");
  const row = await loadConnectorRow(ctx, connectorId);
  return toConnectorDto(row, await listConnectorModelIds(ctx, row.id));
}
