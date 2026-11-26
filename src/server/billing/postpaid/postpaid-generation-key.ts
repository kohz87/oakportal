import { POSTPAID_GENERATION_PREFIX } from "../billing-constants";

// The generation key of a fee line's postpaid entries, e.g. "postpaid-<feeLineId>".
export function postpaidGenerationKey(feeLineId: string): string {
  return POSTPAID_GENERATION_PREFIX + feeLineId;
}
