import type { CompanyEditInput } from "./company-form-input";
import { readAddressInput } from "./read-company-form-extras";
import { readFirstFyeYear } from "./read-first-fye-year";
import { readFyeInput } from "./read-fye-input";
import { readFormText } from "../../_shared/read-form-text";
import { readOptionalText } from "../../_shared/read-optional-text";

// Turns the edit form into the input the update service takes. The owner and paid-up capital keys are never set, so a save
// from this form leaves both as they are. UEN is locked and not read. The first year is sent only when the person changed it.
export function readCompanyEditInput(formData: FormData): CompanyEditInput {
  const firstFinancialYear = readFirstFyeYear(formData);
  return {
    name: readFormText(formData, "name"),
    entityType: readFormText(formData, "entityType"),
    status: readFormText(formData, "status"),
    primarySsicCode: readOptionalText(formData, "primarySsicCode"),
    primarySsicDescription: readOptionalText(formData, "primarySsicDescription"),
    secondarySsicCode: readOptionalText(formData, "secondarySsicCode"),
    secondarySsicDescription: readOptionalText(formData, "secondarySsicDescription"),
    incorporationDate: readOptionalText(formData, "incorporationDate"),
    ...readFyeInput(formData),
    registeredAddress: readAddressInput(formData),
    ...(firstFinancialYear !== undefined ? { firstFinancialYear } : {}),
  };
}
