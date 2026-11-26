import type { AddressValue } from "./bizfile-field-drafts";

// A registered address in the shape the field stores: every part present, missing parts as null.
export function addressValue(address: Partial<AddressValue> & Pick<AddressValue, "streetName" | "postalCode">): AddressValue {
  return {
    block: address.block ?? null,
    streetName: address.streetName,
    level: address.level ?? null,
    unit: address.unit ?? null,
    buildingName: address.buildingName ?? null,
    postalCode: address.postalCode,
  };
}
