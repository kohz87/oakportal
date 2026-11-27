// True when reading a stored file failed because the file is not on disk (the database row outlived the file).
export function isMissingFileError(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: unknown }).code === "ENOENT";
}
