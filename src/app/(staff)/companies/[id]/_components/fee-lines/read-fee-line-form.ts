import { readFormText } from "../../../../_shared/read-form-text";
import { readFeeTiers } from "./read-fee-tiers";

// The fee line fields of the fee line form, shaped for the billing fee line services (zod validates them there). The
// currency, custom cadence label and order are not on the form, so they are not sent: a new fee is in SGD, a changed one keeps its own.
export function readFeeLineForm(formData: FormData) {
  return {
    description: readFormText(formData, "description"),
    amount: readFormText(formData, "amount"),
    billingFrequency: readFormText(formData, "billingFrequency"),
    billingStartDate: readFormText(formData, "billingStartDate") || null,
    billingTiming: readFormText(formData, "billingTiming"),
    postpaidTrigger: readFormText(formData, "postpaidTrigger") || null,
    tieredPricing: readFeeTiers(formData),
    isIncluded: formData.get("isIncluded") === "on",
  };
}
