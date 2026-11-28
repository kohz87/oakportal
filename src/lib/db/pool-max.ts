// The pg pool size. Optional env var OAKPORTAL_DB_POOL_MAX (a whole number from 1 to 200); empty means 10, the pg default.
export const DEFAULT_POOL_MAX = 10;

export function readPoolMax(env: Record<string, string | undefined> = process.env): number {
  const raw = env.OAKPORTAL_DB_POOL_MAX?.trim();
  if (!raw) return DEFAULT_POOL_MAX;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 200) {
    throw new Error("OAKPORTAL_DB_POOL_MAX must be a whole number from 1 to 200.");
  }
  return value;
}
