import { readFormText } from "@/app/(staff)/_shared/read-form-text";

// The manual-rate fields as the service expects them. The reason is null when left empty.
export function readManualRateForm(formData: FormData): {
  sourceCurrency: string;
  rate: string;
  rateDate: string;
  reason: string | null;
} {
  const reason = readFormText(formData, "reason");
  return {
    sourceCurrency: readFormText(formData, "sourceCurrency"),
    rate: readFormText(formData, "rate"),
    rateDate: readFormText(formData, "rateDate"),
    reason: reason === "" ? null : reason,
  };
}
