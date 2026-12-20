import type { FormFieldType } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { sanitizeFormHtml } from "./public/sanitize-form-html";

// The label to store. A question whose content lives elsewhere (an information block, a page break, a hidden question) may
// have none; every other question needs one. An FAQ's main header is HTML, so it is cleaned. Nothing else is changed.
export function prepareFieldLabel(label: string, type: FormFieldType, inputType: string | null): string | null {
  if (label === "") {
    const optional = type === "PARAGRAPH" || type === "PAGE_BREAK" || type === "HIDDEN" || (inputType?.startsWith("info_") ?? false);
    if (!optional) throw new ValidationError("Give the question a label.", { label: ["Give the question a label."] });
    return null;
  }
  return inputType === "info_faq" ? sanitizeFormHtml(label) : label;
}
