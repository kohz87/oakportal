import type { CompanySeed } from "./companies-data";
import { toIsoDate } from "./acra-iso-date";
import { postalCodeOf } from "./acra-postal-code";
import type { AcraEntitySeed } from "./acra-entity-seed";

// The register row for a seeded client company (same UEN and name). Type text matches what the ACRA sync stores.
export function clientRow(seed: CompanySeed): AcraEntitySeed {
  return {
    uen: seed.uen,
    entityName: seed.name,
    entityStatus: "Live Company",
    entityType: "Local Company",
    companyTypeDescription: "Private Company Limited By Shares",
    registrationIncorporateDate: toIsoDate(seed.incorporated),
    primarySsicCode: seed.ssic.code,
    primarySsicDescription: seed.ssic.description,
    postalCode: postalCodeOf(seed.address),
    address: seed.address,
  };
}
