import { formatLetterAddress } from "./format-letter-address";

// The company.address.* fields from the company's current registered address.
export function buildOakDocAddress(
  address: { block: string | null; streetName: string; level: string | null; unit: string | null; buildingName: string | null; postalCode: string; country: string | null } | null,
): Record<string, string> {
  if (!address) return {};
  return {
    "company.address.block": address.block ?? "",
    "company.address.street": address.streetName,
    "company.address.level": address.level ?? "",
    "company.address.unit": address.unit ?? "",
    "company.address.building": address.buildingName ?? "",
    "company.address.postalCode": address.postalCode,
    "company.address.letter": formatLetterAddress({
      block: address.block,
      street: address.streetName,
      level: address.level,
      unit: address.unit,
      building: address.buildingName,
      postalCode: address.postalCode,
      country: address.country,
    }) ?? "",
  };
}
