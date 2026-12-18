import type { BizfileExtraction } from "./bizfile-extraction-schema";
import { addressValue } from "./address-value";

const SCALAR_KEYS = [
  "name",
  "uen",
  "entityType",
  "status",
  "incorporationDate",
  "registrationDate",
  "primarySsicCode",
  "primarySsicDescription",
] as const;

// The values for buildCompanyProposalFields: only what the reading has. Officers, ID numbers and anything else are left out.
export function bizfileToNewCompanyValues(extracted: BizfileExtraction): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const key of SCALAR_KEYS) {
    const value = extracted[key];
    if (value !== undefined && value !== null && value !== "") values[key] = value;
  }
  if (extracted.registeredAddress) values.registeredAddress = addressValue(extracted.registeredAddress);
  return values;
}
