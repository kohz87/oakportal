// One file inside a tar archive: its name in the archive, its bytes and its modification time (Unix seconds).
export interface TarEntry {
  name: string;
  bytes: Uint8Array;
  mtimeSeconds?: number;
}

// Every tar header and every padded data run is a multiple of this many bytes.
export const TAR_BLOCK = 512;
