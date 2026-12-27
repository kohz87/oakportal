import type { PersonRecord } from "../group-same-person";

/** An ID number as it is stored: hash of all of it, last4 in the clear (null for 8 characters or fewer), isJudged where it counts for who is one person (idNumberKey). */
export type EntryNumber = { hash: string; last4: string | null; isJudged: boolean };

// A post or a holding of a company, as the question "Same person?" reads it. key: "officer:<id>" or "shareholder:<id>". what: "Director", "Shareholder". numbers, nationalities: its own and its contact's. kind: what it is known to be. Server only.
export type PersonEntry = PersonRecord & { key: string; what: string; numbers: EntryNumber[]; nationalities: string[]; kind: "person" | "company" | null };
