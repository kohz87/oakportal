import type { DateInstead } from "./date-instead-text";

/** What the agreement of a document gives for one of its fields, as it prints ("" for nothing), and where it came from (LiveField.sourceNote). text and forWords as for the date Save puts in a made draft. */
export type AgreedValue = DateInstead & { value: string; sourceNote: string | null };
