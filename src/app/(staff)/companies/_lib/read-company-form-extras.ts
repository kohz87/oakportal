import type { CompanyFormAddressInput } from "./company-form-input";
import { readFormText } from "./read-form-text";
import { readOptionalFormText } from "./read-optional-form-text";

// The registered address fields of the company form; null when all of them are blank.
export function readAddressInput(formData: FormData): CompanyFormAddressInput | null {
  const address: CompanyFormAddressInput = {
    postalCode: readFormText(formData, "addrPostalCode"),
    streetName: readFormText(formData, "addrStreetName"),
    block: readOptionalFormText(formData, "addrBlock"),
    level: readOptionalFormText(formData, "addrLevel"),
    unit: readOptionalFormText(formData, "addrUnit"),
    buildingName: readOptionalFormText(formData, "addrBuilding"),
  };
  const blank = Object.values(address).every((value) => value === null || value === "");
  return blank ? null : address;
}
