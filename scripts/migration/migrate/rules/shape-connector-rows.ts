import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";
import { reencryptSourceSecret } from "../transform/reencrypt-source-secret";
import { buildConnectorConfig } from "./build-connector-config";
import { connectorTarget } from "./connector-target";
import { loadConnectorModelIds } from "./load-connector-model-ids";

// Adds the Oakportal type, provider and re-encrypted settings to each Oakcloud connector row, or a _skip reason.
// A secret the source cannot open (locked in the backup, or no key for the live fixture) skips that connector with the reason.
export async function shapeConnectorRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  const modelIds = await loadConnectorModelIds(ctx);
  return rows.map((row) => {
    if (row.deletedAt !== null && row.deletedAt !== undefined) return { ...row, _skip: "connector is deleted in Oakcloud" };
    const target = connectorTarget(row.provider);
    if (target === null) return { ...row, _skip: "no Oakportal connector for provider " + String(row.provider) };
    try {
      const plain = ctx.source.openSecret(String(row.credentials ?? ""));
      const encrypted = reencryptSourceSecret(plain, (credentials) =>
        buildConnectorConfig(target, credentials, row.settings, modelIds.get(String(row.id)) ?? []),
      );
      if (encrypted === null) return { ...row, _skip: "settings do not fit Oakportal's " + target.type + " connector form" };
      return { ...row, _type: target.type, _provider: target.provider, _configEncrypted: encrypted };
    } catch (err) {
      return { ...row, _skip: (err as Error).message };
    }
  });
}
