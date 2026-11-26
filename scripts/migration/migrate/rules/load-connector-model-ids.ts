import type { MigrationContext } from "../context/types";
import { SOURCE_SETUP } from "../source-map/source-setup";

// The enabled model ids of each Oakcloud connector, oldest first (the first one is the default when settings name none).
export async function loadConnectorModelIds(ctx: MigrationContext): Promise<Map<string, string[]>> {
  const t = SOURCE_SETUP.ConnectorModelConfig;
  const found = await ctx.source.query<{ connectorId: string; modelId: string }>(
    `SELECT "${t.cols.connectorId}" AS "connectorId", "${t.cols.modelId}" AS "modelId" FROM "${t.table}" WHERE "${t.cols.isEnabled}" = true ORDER BY "${t.cols.createdAt}", "${t.cols.id}"`,
  );
  const byConnector = new Map<string, string[]>();
  for (const row of found) byConnector.set(row.connectorId, [...(byConnector.get(row.connectorId) ?? []), row.modelId]);
  return byConnector;
}
