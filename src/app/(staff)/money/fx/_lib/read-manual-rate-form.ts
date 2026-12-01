import { OTHER_CURRENCY } from "./currency-options";
import { readFormText } from "@/app/(staff)/_shared/read-form-text";

// The manual-rate fields as the service expects them. The reason is null when left empty.
export function readManualRateForm(formData: FormData): {
  sourceCurrency: string;
  rate: string;
  rateDate: string;
  reason: string | null;
} {
  const reason = readFormText(formData, "reason");
  // "Other" in the currency list means the code typed in the box beside it.
  const chosen = readFormText(formData, "sourceCurrency");
  return {
    sourceCurrency: chosen === OTHER_CURRENCY ? readFormText(formData, "otherCurrency") : chosen,
    rate: readFormText(formData, "rate"),
    rateDate: readFormText(formData, "rateDate"),
    reason: reason === "" ? null : reason,
  };
}
