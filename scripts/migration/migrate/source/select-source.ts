import { resolve } from "node:path";
import { createDiskFilesPort } from "./disk-files-port";
import { createPgSourcePort } from "./pg-source-port";
import { openSourceConnection } from "./source-connection";
import type { SourceFilesPort, SourcePort } from "./source-port";
import { assertSafeSourceUrl } from "./source-url-guard";

export interface SelectedSource {
  port: SourcePort;
  files: SourceFilesPort | null;
}

// The live source is the made-up fixture database only: SOURCE_DATABASE_URL is refused unless it is exactly that database on
// this machine. SOURCE_UPLOADS_DIR gives its files and SOURCE_ENCRYPTION_KEY (the fixture's made-up key) its connector secrets.
// Real Oakcloud data is never read through a connection; it comes in through an .oakbackup (runOakcloudImport).
export async function selectSource(env: Record<string, string | undefined>): Promise<SelectedSource> {
  const connection = await openSourceConnection(assertSafeSourceUrl(env.SOURCE_DATABASE_URL, env));
  return {
    port: createPgSourcePort(connection, env.SOURCE_ENCRYPTION_KEY || null),
    files: env.SOURCE_UPLOADS_DIR ? createDiskFilesPort(resolve(env.SOURCE_UPLOADS_DIR)) : null,
  };
}
