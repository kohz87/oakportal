// 50 GB unless OAKCLOUD_IMPORT_MAX_BYTES holds a positive whole number of bytes. Anything else falls back to the default.
export const DEFAULT_OAKCLOUD_IMPORT_MAX_BYTES = 50 * 1024 * 1024 * 1024;

export function oakcloudImportMaxBytes(env: Record<string, string | undefined> = process.env): number {
  const raw = env.OAKCLOUD_IMPORT_MAX_BYTES?.trim();
  if (!raw) return DEFAULT_OAKCLOUD_IMPORT_MAX_BYTES;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : DEFAULT_OAKCLOUD_IMPORT_MAX_BYTES;
}
