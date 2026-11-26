import type { CompanyFormInput } from "./company-form-input";
import { readCapitalInput } from "./read-capital-input";
import { readAddressInput } from "./read-company-form-extras";
import { parseFyeOptionValue } from "./parse-fye-option-value";
import { readFormText } from "./read-form-text";
import { readOptionalFormText } from "./read-optional-form-text";

// Turns the company form into the input the services take. Blank optional fields become null.
// Validation is left to the zod schemas, so a blank name still reaches them and comes back as a field error.
export function readCompanyFormInput(formData: FormData): CompanyFormInput {
  const fye = parseFyeOptionValue(readFormText(formData, "fye"));
  return {
    name: readFormText(formData, "name"),
    uen: readFormText(formData, "uen"),
    entityType: readFormText(formData, "entityType"),
    status: readFormText(formData, "status"),
    primarySsicCode: readOptionalFormText(formData, "primarySsicCode"),
    primarySsicDescription: readOptionalFormText(formData, "primarySsicDescription"),
    incorporationDate: readOptionalFormText(formData, "incorporationDate"),
    financialYearEndDay: fye?.financialYearEndDay ?? null,
    financialYearEndMonth: fye?.financialYearEndMonth ?? null,
    ownerUserId: readOptionalFormText(formData, "ownerUserId"),
    registeredAddress: readAddressInput(formData),
    paidUpCapital: readCapitalInput(formData),
  };
}
