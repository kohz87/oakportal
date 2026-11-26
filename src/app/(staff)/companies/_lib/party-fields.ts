export type PartyKind = "officers" | "shareholders" | "charges";

export interface PartyFieldList {
  /** Fields a person types; a row with all of them blank is skipped. */
  entry: readonly string[];
  /** Selects, ticks and fields with a default; they never make a row count as filled in. */
  choice: readonly string[];
}

export const MAX_FORM_PARTY_ROWS = 20;

// The form fields of each repeatable row. A field is named "<kind>.<row>.<field>", which is also the key its
// error comes back under, for example "officers.0.name".
export const PARTY_FIELDS: Record<PartyKind, PartyFieldList> = {
  officers: {
    entry: ["name", "idNumber", "nationality", "appointmentDate", "address"],
    choice: ["role", "identificationType"],
  },
  shareholders: {
    entry: ["name", "numberOfShares", "percentageHeld", "idNumber", "nationality", "allotmentDate", "address"],
    choice: ["shareholderType", "shareClass", "isNominee", "identificationType"],
  },
  charges: {
    entry: ["chargeHolderName", "chargeNumber", "chargeType", "amountSecured", "registrationDate", "description"],
    choice: [],
  },
};

export const PARTY_KINDS: readonly PartyKind[] = ["officers", "shareholders", "charges"];
