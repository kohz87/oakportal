import type { PersonRecord } from "../group-same-person";

// A post or a holding of a company, as the question "Same person?" reads it. key: "officer:<id>" or "shareholder:<id>". what: "Director", "Shareholder". numbers, nationalities: its own and its contact's; of a number its stored hash, and what may be
// said of it ("ID ending 567D"). kind: what it is known to be. Server only.
export type PersonEntry = PersonRecord & { key: string; what: string; numbers: { hash: string; said: string }[]; nationalities: string[]; kind: "person" | "company" | null };
