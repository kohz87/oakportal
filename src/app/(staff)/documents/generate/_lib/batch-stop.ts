import type { DocumentPlace } from "./document-place";

/** Something that keeps the batch from being made: the whole sentence, the same in a few words for a low window, and where it is settled. Null where no document of the batch is the place. */
export type BatchStop = { text: string; short?: string; to: DocumentPlace | null };
