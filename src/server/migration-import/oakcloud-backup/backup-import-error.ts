// Every refusal the backup reader makes. Messages are safe to show: they never carry a password, key or row value.
export class BackupImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupImportError";
  }
}
