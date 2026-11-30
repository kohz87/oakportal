import type { AcraPrefill } from "./load-acra-prefill";

// The keys ACRA can fill. The agent's own value always wins; ACRA only fills a key the agent left out.
const PREFILLABLE_KEYS = ["name", "entityType", "incorporationDate", "primarySsicCode", "primarySsicDescription", "registeredAddress"] as const;

// Merges the agent's values with the ACRA prefill and lists which keys came from ACRA, so the proposal can say so.
export function mergeCompanyProposal(
  agent: Record<string, unknown>,
  prefill: AcraPrefill | null,
): { values: Record<string, unknown>; prefilled: string[] } {
  const values: Record<string, unknown> = { ...agent };
  const prefilled: string[] = [];
  if (prefill === null) return { values, prefilled };
  for (const key of PREFILLABLE_KEYS) {
    const fromAcra = prefill[key];
    if (values[key] !== undefined || fromAcra === null) continue;
    values[key] = fromAcra;
    prefilled.push(key);
  }
  return { values, prefilled };
}
