// Where file bytes live. Keys are relative paths such as "<workspaceId>/2026/11/<id>-name.pdf".
export interface StorageProvider {
  readonly id: string;
  put(key: string, bytes: Uint8Array): Promise<void>;
  get(key: string): Promise<Uint8Array>;
  remove(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
