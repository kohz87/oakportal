import type { MigrationContext } from "../context/types";
import { SOURCE_SETUP } from "../source-map/source-setup";

// The enabled model ids of each Oakcloud connector, oldest first (the first one is the default when settings name none).
export async function loadConnectorModelIds(ctx: MigrationContext): Promise<Map<string, string[]>> {
  const t = SOURCE_SETUP.ConnectorModelConfig;
  const found = await ctx.source.readTable({
    table: t.table,
    columns: [t.cols.connectorId, t.cols.modelId],
    equals: { [t.cols.isEnabled]: true },
    orderBy: [t.cols.createdAt, t.cols.id],
  });
  const byConnector = new Map<string, string[]>();
  for (const row of found) {
    const connectorId = String(row[t.cols.connectorId]);
    byConnector.set(connectorId, [...(byConnector.get(connectorId) ?? []), String(row[t.cols.modelId])]);
  }
  return byConnector;
}
