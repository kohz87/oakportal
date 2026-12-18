import type { Prisma } from "@/generated/prisma/client";
import { NEW_COMPANY_FIELDS, NEW_COMPANY_PREFIX } from "@/server/intake/appliers/onboarding-field-keys";
import type { AgentProposalField } from "@/server/mcp/propose";

type NewCompanyKey = (typeof NEW_COMPANY_FIELDS)[number];

const FIELD_LABELS: Record<NewCompanyKey, string> = {
  name: "Company name",
  uen: "UEN",
  entityType: "Entity type",
  status: "Status",
  incorporationDate: "Incorporation date",
  registrationDate: "Registration date",
  primarySsicCode: "SSIC code",
  primarySsicDescription: "SSIC description",
  financialYearEnd: "Financial year end",
  registeredAddress: "Registered address",
  paidUpCapital: "Paid-up capital",
  ownerUserId: "Owner (a workspace member)",
  reason: "Reason",
};

// One proposal field per value that is set, keyed newCompany.<key>. Values are strings, numbers or plain objects (money is a
// digit string), so the rows store as JSON. A value taken from ACRA says so in its label.
export function buildCompanyProposalFields(
  values: Record<string, unknown>,
  prefilled: readonly string[],
  dataAsOf: string | null,
  // Display name only. The field value stays the user id, because the applier reads the owner from it.
  ownerName: string | null = null,
): AgentProposalField[] {
  const fields: AgentProposalField[] = [];
  for (const key of NEW_COMPANY_FIELDS) {
    const value = values[key];
    if (value === undefined || value === null) continue;
    const fromAcra = dataAsOf !== null && prefilled.includes(key);
    fields.push({
      fieldKey: NEW_COMPANY_PREFIX + key,
      label: FIELD_LABELS[key] + (key === "ownerUserId" && ownerName ? ": " + ownerName : "") + (fromAcra ? " (from ACRA data as of " + dataAsOf + ")" : ""),
      incomingValue: value as Prisma.InputJsonValue,
    });
  }
  return fields;
}
