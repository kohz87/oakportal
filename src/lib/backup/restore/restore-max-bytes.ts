const DEFAULT_RESTORE_MAX_BYTES = 2 * 1024 * 1024 * 1024;

// The largest backup (uncompressed, as a tar) a restore opens. RESTORE_MAX_BYTES in the environment, default 2 GB.
export function restoreMaxBytes(): number {
  const text = process.env.RESTORE_MAX_BYTES;
  if (!text || !/^[1-9][0-9]{0,15}$/.test(text)) return DEFAULT_RESTORE_MAX_BYTES;
  return Number(text);
}
