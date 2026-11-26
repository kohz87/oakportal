import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { ConnectorDto } from "./connector-dto";
import { toConnectorDto } from "./to-connector-dto";

// Every connector of the workspace, redacted, grouped by type on the page.
export async function listConnectors(ctx: Ctx): Promise<ConnectorDto[]> {
  await requirePermission(ctx, "connectors", "read");
  const db = getScopedDb(ctx);
  const rows = await db.connector.findMany({ orderBy: [{ type: "asc" }, { name: "asc" }] });
  const models = await db.connectorModelConfig.findMany({
    where: { connectorId: { in: rows.map((row) => row.id) } },
    select: { connectorId: true, modelId: true },
    orderBy: { modelId: "asc" },
  });
  return rows.map((row) =>
    toConnectorDto(
      row,
      models.filter((model) => model.connectorId === row.id).map((model) => model.modelId),
    ),
  );
}
