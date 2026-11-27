// True for a storedPath value this module could have written.
const STORED = /^imports\/[A-Za-z0-9_-]{1,100}\.oakbackup$/;

export function isImportStoredPath(value: string): boolean {
  return STORED.test(value);
}
