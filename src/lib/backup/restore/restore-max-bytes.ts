const DEFAULT_RESTORE_MAX_BYTES = 256 * 1024 * 1024;

// The most record data (the rows, as text) a restore opens: it is held in memory while the restore runs, the files are not.
// RESTORE_MAX_BYTES in the environment.
export function restoreMaxBytes(): number {
  const text = process.env.RESTORE_MAX_BYTES;
  if (!text || !/^[1-9][0-9]{0,15}$/.test(text)) return DEFAULT_RESTORE_MAX_BYTES;
  return Number(text);
}
