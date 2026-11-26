import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";
import { reencryptSourceSecret } from "../transform/reencrypt-source-secret";
import { buildConnectorConfig } from "./build-connector-config";
import { connectorTarget } from "./connector-target";
import { loadConnectorModelIds } from "./load-connector-model-ids";

const NO_KEY = "SOURCE_ENCRYPTION_KEY is not set, so connector secrets cannot be read; connector not migrated";

// Adds the Oakportal type, provider and re-encrypted settings to each Oakcloud connector row, or a _skip reason.
// Without the source key no connector is migrated, and the report says so once.
export async function shapeConnectorRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  const live = rows.filter((row) => row.deletedAt === null || row.deletedAt === undefined);
  if (live.length > 0 && ctx.sourceEncryptionKey === null) {
    ctx.warnings.push({ module: "setup", table: "Connector", sourceId: null, message: NO_KEY });
  }
  const modelIds = await loadConnectorModelIds(ctx);
  return rows.map((row) => {
    if (row.deletedAt !== null && row.deletedAt !== undefined) return { ...row, _skip: "connector is deleted in Oakcloud" };
    if (ctx.sourceEncryptionKey === null) return { ...row, _skip: NO_KEY };
    const target = connectorTarget(row.provider);
    if (target === null) return { ...row, _skip: "no Oakportal connector for provider " + String(row.provider) };
    try {
      const encrypted = reencryptSourceSecret(String(row.credentials ?? ""), ctx.sourceEncryptionKey, (credentials) =>
        buildConnectorConfig(target, credentials, row.settings, modelIds.get(String(row.id)) ?? []),
      );
      if (encrypted === null) return { ...row, _skip: "settings do not fit Oakportal's " + target.type + " connector form" };
      return { ...row, _type: target.type, _provider: target.provider, _configEncrypted: encrypted };
    } catch (err) {
      return { ...row, _skip: (err as Error).message };
    }
  });
}
