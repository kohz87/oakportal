import { ValidationError } from "@/lib/errors";
import { parseFyeOptionValue } from "./parse-fye-option-value";
import { readFormText } from "../../_shared/read-form-text";

const BAD_FYE = "Choose a financial year end from the list.";

// The financial year end the company form sent. A form that did not send the field at all gives nothing, so the saved
// year end is kept (an edit must never clear it by accident). Only a blank choice ("Not set") clears it, on purpose;
// a value that is not a real day and month is refused, never read as "clear".
export function readFyeInput(formData: FormData): { financialYearEndDay?: number | null; financialYearEndMonth?: number | null } {
  if (!formData.has("fye")) return {};
  const text = readFormText(formData, "fye");
  if (text === "") return { financialYearEndDay: null, financialYearEndMonth: null };
  const fye = parseFyeOptionValue(text);
  if (!fye) throw new ValidationError(BAD_FYE, { financialYearEndDay: [BAD_FYE] });
  return { financialYearEndDay: fye.financialYearEndDay, financialYearEndMonth: fye.financialYearEndMonth };
}
