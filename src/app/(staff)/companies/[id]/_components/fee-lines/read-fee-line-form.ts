import { readFormText } from "../../../../_shared/read-form-text";
import { readFeeLineTiers } from "./read-fee-line-tiers";

// The fee line fields of the fee line form, shaped for the billing fee line services (zod validates them there).
export function readFeeLineForm(formData: FormData) {
  return {
    description: readFormText(formData, "description"),
    amount: readFormText(formData, "amount"),
    currency: "SGD",
    billingFrequency: readFormText(formData, "billingFrequency"),
    customFrequencyLabel: null,
    billingStartDate: readFormText(formData, "billingStartDate") || null,
    billingTiming: readFormText(formData, "billingTiming"),
    postpaidTrigger: readFormText(formData, "postpaidTrigger") || null,
    tieredPricing: formData.get("tiered") === "on" ? readFeeLineTiers(formData) : null,
    isIncluded: formData.get("isIncluded") === "on",
    displayOrder: Number(readFormText(formData, "displayOrder") || "0"),
  };
}
