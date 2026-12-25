import type { z } from "zod";
import { CUSTOM_PREPAID_MESSAGE } from "./billing-constants";

// A new prepaid fee needs a fixed cadence: Custom has no interval to bill on. A stored one that already is Custom may stay so (keepUntouchedFeeFields).
export function newCadenceRule(value: { billingTiming: "PREPAID" | "POSTPAID"; billingFrequency: string }, ctx: z.RefinementCtx): void {
  if (value.billingTiming === "PREPAID" && value.billingFrequency === "CUSTOM") ctx.addIssue({ code: "custom", path: ["billingFrequency"], message: CUSTOM_PREPAID_MESSAGE });
}
