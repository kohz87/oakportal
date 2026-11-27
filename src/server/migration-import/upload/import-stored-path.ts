// The value kept in OakcloudImport.storedPath: "imports/<name>.oakbackup", relative to STORAGE_PATH.
// Only a plain file name passes, so no path separator or dot segment can reach the disk.
const SAFE_NAME = /^[A-Za-z0-9_-]{1,100}\.oakbackup$/;

export function importStoredPath(fileName: string): string {
  if (!SAFE_NAME.test(fileName)) throw new Error("Not a safe Oakcloud backup file name.");
  return "imports/" + fileName;
}
