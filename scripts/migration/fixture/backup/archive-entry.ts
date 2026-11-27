// One named entry for the archive writer: bytes already in memory, or the path of a file to copy in.
export interface ArchiveEntry {
  name: string;
  data: Buffer | string;
}
