// A locked backup could not be read or written: wrong password, altered file, bad header or missing key.
export class BackupLockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupLockError";
  }
}
