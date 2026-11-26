import type { CompanyFormCapitalInput } from "./company-form-input";
import { dollarsToCents } from "./dollars-to-cents";
import { readFormText } from "../../_shared/read-form-text";
import { readOptionalText } from "../../_shared/read-optional-text";

// The paid-up capital fields (issued shares and amount in dollars); null when both are blank.
export function readCapitalInput(formData: FormData): CompanyFormCapitalInput | null {
  const shares = readFormText(formData, "capShares").replace(/,/g, "");
  const amount = readFormText(formData, "capAmount");
  if (shares === "" && amount === "") return null;
  return {
    shareCapitalId: readOptionalText(formData, "shareCapitalId"),
    numberOfShares: shares,
    totalValueCents: dollarsToCents(amount),
    currency: "SGD",
  };
}
