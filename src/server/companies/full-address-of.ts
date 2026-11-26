import type { AddressParts } from "./write-company-address";

// The one-line Singapore address shown for a set of address parts.
export function fullAddressOf(parts: AddressParts): string {
  return [
    parts.block,
    parts.streetName,
    parts.buildingName,
    parts.level && parts.unit ? "#" + parts.level + "-" + parts.unit : null,
    "Singapore " + parts.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
}
