import type { NameCheckResultValue } from "./name-check-types";

// The result for a check that could not run (no register data, a timeout, a failed request). It never blocks the form.
export function makeUnavailableNameCheck(name: string, checkedAt: string, reasonCode: string, source?: "client" | "server"): NameCheckResultValue {
  return {
    name,
    available: false,
    assessment: "UNAVAILABLE",
    checkedAt,
    dataAsOf: null,
    records: [],
    reasonCodes: [reasonCode],
    ...(source ? { source } : {}),
  };
}
