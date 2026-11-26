import { COMPANY_ADDRESS_KEY } from "../appliers/field-keys";
import type { BizfileExtraction } from "./bizfile-extraction-schema";
import { addressSame } from "./address-same";
import { addressValue } from "./address-value";

export interface AddressValue {
  block: string | null;
  streetName: string;
  level: string | null;
  unit: string | null;
  buildingName: string | null;
  postalCode: string;
}

// The company as it is on file now, in the same shapes the extraction uses.
export interface CompanySnapshot {
  name: string;
  entityType: string;
  status: string;
  incorporationDate: string | null;
  registrationDate: string | null;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
  registeredAddress: AddressValue | null;
}

export interface FieldDraft {
  fieldKey: string;
  label: string;
  currentValue: unknown;
  incomingValue: unknown;
}

const PROFILE_FIELDS = [
  { key: "name", label: "Company name" },
  { key: "entityType", label: "Entity type" },
  { key: "status", label: "Company status" },
  { key: "incorporationDate", label: "Incorporation date" },
  { key: "registrationDate", label: "Registration date" },
  { key: "primarySsicCode", label: "SSIC code" },
  { key: "primarySsicDescription", label: "SSIC description" },
] as const;

// One draft per value the BizFile gives that differs from the record. Values the BizFile does not state are skipped.
export function buildBizfileFieldDrafts(extracted: BizfileExtraction, current: CompanySnapshot): FieldDraft[] {
  const drafts: FieldDraft[] = [];
  for (const { key, label } of PROFILE_FIELDS) {
    const incoming = extracted[key];
    if (!incoming) continue;
    const existing = current[key];
    if (existing === incoming) continue;
    drafts.push({ fieldKey: "company." + key, label, currentValue: existing ?? null, incomingValue: incoming });
  }
  const address = extracted.registeredAddress;
  if (address) {
    const incoming = addressValue(address);
    if (!addressSame(incoming, current.registeredAddress)) {
      drafts.push({
        fieldKey: COMPANY_ADDRESS_KEY,
        label: "Registered address",
        currentValue: current.registeredAddress,
        incomingValue: incoming,
      });
    }
  }
  return drafts;
}
