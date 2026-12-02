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
  // "Other" in the currency list means the code typed in the box beside it. When that box is blank the literal "OTHER" is sent on purpose:
  // it is not a three-letter code, so the form says "Use a three-letter currency code" (a blank would say "Choose a currency.", which is wrong here).
  const chosen = readFormText(formData, "sourceCurrency");
  return {
    sourceCurrency: chosen === OTHER_CURRENCY ? readFormText(formData, "otherCurrency") || OTHER_CURRENCY : chosen,
    rate: readFormText(formData, "rate"),
    rateDate: readFormText(formData, "rateDate"),
    reason: reason === "" ? null : reason,
  };
}
