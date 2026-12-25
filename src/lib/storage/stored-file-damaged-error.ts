// The bytes on disk are not the ones that were stored (their size or checksum differs from the record). Not used for a file that is
// missing or that the disk refuses to read: those keep their own error.
export class StoredFileDamagedError extends Error {
  constructor() {
    super("Stored file failed its checksum.");
    this.name = "StoredFileDamagedError";
  }
}
