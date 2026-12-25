// Where a backup's entries go, one after another: the file on disk (openArchiveWriter), or memory in tests.
export interface ArchiveWriter {
  // Adds one entry. The body must hold exactly sizeBytes; anything else throws.
  add(name: string, sizeBytes: number, body: Iterable<Uint8Array> | AsyncIterable<Uint8Array>): Promise<void>;
}

export interface ArchiveFileWriter extends ArchiveWriter {
  // Writes the end of the archive and waits until the file is safely on disk.
  finish(): Promise<void>;
  // Stops and lets go of the file, which is then incomplete.
  abort(): Promise<void>;
}
