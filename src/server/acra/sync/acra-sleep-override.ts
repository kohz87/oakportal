// The optional fixed sleep override (ms) from ACRA_SYNC_SLEEP_MS, for tests and one-off backfills. Null when unset or not a
// non-negative number. ACRA_SYNC_SLEEP_MS=0 turns the spacing off.
export function readAcraSleepOverride(): number | null {
  const raw = process.env.ACRA_SYNC_SLEEP_MS;
  if (!raw || raw.trim() === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
