// FATF: a country on the FATF lists. PEP: a politically exposed person, or somebody close to one. SIP and SIE: a special interest person or entity.
export type SentrowebCategory = "FATF" | "PEP" | "SIP" | "SIE";

/** One hit of a search, with only the fields that are kept. It is stored as JSON. */
export type SentrowebMatch = {
  category: SentrowebCategory;
  name: string;
  /** The nationality of a person, or the country of an entity. */
  country: string | null;
  dateOfBirth: string | null;
  yearOfBirth: string | null;
  /** The lists it stands on, such as "Current Sanctions". */
  source: string | null;
  /** Sentroweb's own word for the kind of hit. */
  matchType: string | null;
  uniqueId: string | null;
  aliases: string[];
};
