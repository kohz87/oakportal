// Where file bytes live. Keys are relative paths such as "<workspaceId>/2026/11/<id>-name.pdf".
export interface StorageProvider {
  readonly id: string;
  put(key: string, bytes: Uint8Array): Promise<void>;
  // Writes only when nothing is at the key yet (exclusive create). False when something, even a dangling link, is already there.
  putNew(key: string, bytes: Uint8Array): Promise<boolean>;
  get(key: string): Promise<Uint8Array>;
  remove(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
