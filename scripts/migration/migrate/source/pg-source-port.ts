import { decryptSourceSecret } from "../transform/decrypt-source-secret";
import { buildTableSelect } from "./build-table-select";
import type { SourceConnection } from "./source-connection";
import type { SourcePort, TableRead } from "./source-port";

// The live Oakcloud database, read through the read-only connection that openSourceConnection returns.
export function createPgSourcePort(connection: SourceConnection, sourceKey: string | null): SourcePort {
  return {
    kind: "pg",
    readTable(read: TableRead) {
      const { sql, params } = buildTableSelect(read);
      return connection.query<Record<string, unknown>>(sql, params);
    },
    openSecret(stored: string): string {
      if (sourceKey === null) throw new Error("SOURCE_ENCRYPTION_KEY is not set, so connector secrets cannot be read");
      return decryptSourceSecret(stored, sourceKey);
    },
    close: () => connection.close(),
  };
}
