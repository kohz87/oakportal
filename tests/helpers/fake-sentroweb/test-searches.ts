import type { SentrowebSearch } from "@/server/screening/sentroweb/types";

export const BLANK = { country: null, dateOfBirth: null, gender: null, fuzzy: false };
export const COMPANY: SentrowebSearch = { ...BLANK, name: "ZZ UX TEST Pte. Ltd.", searchType: "ENTITY" };
export const PERSON: SentrowebSearch = { ...BLANK, name: "ZZ UX TEST Person", searchType: "INDIVIDUAL" };
export const MATCH: SentrowebSearch = { ...PERSON, name: "ZZ UX TEST Match" };
/** A country and a date of birth that Sentroweb takes. */
export const DETAILS = { country: "Singapore", dateOfBirth: "1980-01-01" };
