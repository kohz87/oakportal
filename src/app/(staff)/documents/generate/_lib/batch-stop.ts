import type { DocumentPlace } from "./document-place";

/** Something that keeps the batch from being made: the whole sentence, the same in a few words for a low window or a phone, and where it is settled. Null where no document of the batch is the place. here: what
 * the bar says instead while the page itself shows said, its own words for it. */
export type BatchStop = { text: string; short?: string; here?: string; said?: string; to: DocumentPlace | null };
