// One file inside a tar archive as it is read: its name, its size and its bytes in pieces.
export interface TarStreamEntry {
  name: string;
  sizeBytes: number;
  body: AsyncIterable<Uint8Array>;
}

// Every tar header and every padded data run is a multiple of this many bytes.
export const TAR_BLOCK = 512;
