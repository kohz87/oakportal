/** Shared, deterministic ids and dates for the made-up fixture. */
export const TENANT_ID = "fx_tenant_01";
/** Fixed "now" for every timestamp, in Asia/Singapore wall-clock terms (stored without a zone offset). */
export const NOW = "2026-11-20 09:00:00";

/** Builds a readable id such as fx_co_03. */
export function fxid(kind: string, n: number): string {
  return `fx_${kind}_${String(n).padStart(2, "0")}`;
}
