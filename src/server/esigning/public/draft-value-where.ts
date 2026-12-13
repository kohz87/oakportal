// The draft marker for field value rows. A row is a draft while its recipient is not SIGNED; signing replaces the
// drafts with the final rows and sets SIGNED in one transaction. Every reader of value rows uses these constants.
export const DRAFT_VALUE_WHERE = { recipient: { status: { not: "SIGNED" as const } } };
export const FINAL_VALUE_WHERE = { recipient: { status: "SIGNED" as const } };
// The two stored-file names of signature and initials pictures saved as drafts.
export const DRAFT_FILE_PREFIX = "esign-draft-";
export const DRAFT_FILE_NAMES = [DRAFT_FILE_PREFIX + "signature.png", DRAFT_FILE_PREFIX + "initials.png"];
export const MAX_DRAFT_TEXT = 2000;
