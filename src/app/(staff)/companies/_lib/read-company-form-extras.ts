import type { CompanyFormAddressInput } from "./company-form-input";
import { readFormText } from "../../_shared/read-form-text";
import { readOptionalText } from "../../_shared/read-optional-text";

// The registered address fields of the company form; null when all of them are blank.
export function readAddressInput(formData: FormData): CompanyFormAddressInput | null {
  const address: CompanyFormAddressInput = {
    postalCode: readFormText(formData, "addrPostalCode"),
    streetName: readFormText(formData, "addrStreetName"),
    block: readOptionalText(formData, "addrBlock"),
    level: readOptionalText(formData, "addrLevel"),
    unit: readOptionalText(formData, "addrUnit"),
    buildingName: readOptionalText(formData, "addrBuilding"),
  };
  const blank = Object.values(address).every((value) => value === null || value === "");
  return blank ? null : address;
}
