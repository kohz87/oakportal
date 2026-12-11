import { firstParam } from "@/lib/url/first-param";
import type { AgreementStatusFilter } from "@/server/agreements/agreement-status-where";
import { AGREEMENT_STATUS_OPTIONS } from "./agreement-status-options";

export type AgreementListFilters = { q?: string; status?: AgreementStatusFilter; renewing?: true };

// Read the agreements search and filters from the address. An unknown value is dropped, so a typed-in or stale link never breaks the list.
export function parseAgreementFilters(params: Record<string, string | string[] | undefined>): AgreementListFilters {
  const q = firstParam(params.q)?.trim().slice(0, 200) || undefined;
  const statusValue = firstParam(params.status);
  const status = AGREEMENT_STATUS_OPTIONS.find((option) => option.value === statusValue)?.value;
  const renewing = firstParam(params.renewing) === "soon" ? true : undefined;
  return { q, status, renewing };
}
