// One file inside a tar archive held in memory, as backups were built and read before they were streamed.
export interface TarEntry {
  name: string;
  bytes: Uint8Array;
  mtimeSeconds?: number;
}
