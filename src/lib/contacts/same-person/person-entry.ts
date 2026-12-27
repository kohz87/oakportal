import type { PersonRecord } from "../group-same-person";

// A post or a holding of a company, as the question "Same person?" reads it. key: "officer:<id>" or "shareholder:<id>". what: "Director", "Shareholder". nationality: its own and its contact's. kind: what it is known to be. Server only.
export type PersonEntry = PersonRecord & { key: string; what: string; nationalities: string[]; kind: "person" | "company" | null };
