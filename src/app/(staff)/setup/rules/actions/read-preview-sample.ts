import { ValidationError } from "@/lib/errors";
import { parseWholeNumber } from "../_lib/parse-whole-number";
import { readFormText } from "../../../_shared/read-form-text";

export type PreviewSampleInput = {
  periodStart: string;
  periodEnd: string;
  financialYearEnd: { day: number; month: number } | null;
  incorporationDate: string | null;
};

// The sample inputs for Preview dates. The financial year end needs both a day and a month, or neither.
export function readPreviewSample(formData: FormData): PreviewSampleInput {
  const fyeDay = readFormText(formData, "fyeDay");
  const fyeMonth = readFormText(formData, "fyeMonth");
  let financialYearEnd: { day: number; month: number } | null = null;
  if (fyeDay !== "" || fyeMonth !== "") {
    const day = parseWholeNumber(fyeDay, 1, 31);
    const month = parseWholeNumber(fyeMonth, 1, 12);
    if (day === null || month === null) {
      throw new ValidationError("Some fields are invalid", { financialYearEnd: ["Enter both a day and a month for the financial year end."] });
    }
    financialYearEnd = { day, month };
  }
  const incorporationDate = readFormText(formData, "incorporationDate");
  return {
    periodStart: readFormText(formData, "periodStart"),
    periodEnd: readFormText(formData, "periodEnd"),
    financialYearEnd,
    incorporationDate: incorporationDate === "" ? null : incorporationDate,
  };
}
