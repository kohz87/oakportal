import type { FullBackupManifest } from "./manifest-schema";

// A backup extracted to a staging folder. Read only through its methods; dispose() removes the folder.
export interface OakcloudBackupHandle {
  readonly manifest: FullBackupManifest;
  readTableRows(table: string, preserveNumbers?: ReadonlySet<string>): AsyncGenerator<Record<string, unknown>>;
  readFileBytes(key: string): Promise<Uint8Array>;
  dispose(): Promise<void>;
}
