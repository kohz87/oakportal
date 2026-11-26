import { z } from "zod";

// A postpaid fee bills on a filing; a prepaid one on a schedule. Shared by fee templates and fee lines.
type TimingFields = {
  billingTiming: "PREPAID" | "POSTPAID";
  billingFrequency: string;
  postpaidTrigger?: string | null;
  tieredPricing?: unknown;
};

export function timingRules(value: TimingFields, ctx: z.RefinementCtx): void {
  if (value.billingTiming === "POSTPAID" && !value.postpaidTrigger) {
    ctx.addIssue({ code: "custom", path: ["postpaidTrigger"], message: "Choose the filing that raises this bill" });
  }
  if (value.billingTiming === "PREPAID" && value.postpaidTrigger) {
    ctx.addIssue({ code: "custom", path: ["postpaidTrigger"], message: "Only postpaid fees have a filing trigger" });
  }
  if (value.billingTiming === "PREPAID" && value.billingFrequency === "CUSTOM") {
    ctx.addIssue({ code: "custom", path: ["billingFrequency"], message: "Choose a fixed cadence for prepaid fees" });
  }
  if (value.billingTiming === "PREPAID" && value.tieredPricing) {
    ctx.addIssue({ code: "custom", path: ["tieredPricing"], message: "Tiered pricing is for postpaid fees" });
  }
}
