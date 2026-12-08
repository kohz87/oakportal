import { FILING_BACKOFF_BASE_MS, FILING_BACKOFF_CAP_MS } from "@/lib/sharepoint/sharepoint-constants";

// The wait before the next try of a filing that has been tried `attempts` times: a minute, doubled each time, never more than an hour.
export function filingBackoffMs(attempts: number): number {
  return Math.min(FILING_BACKOFF_CAP_MS, FILING_BACKOFF_BASE_MS * 2 ** Math.max(0, attempts - 1));
}
