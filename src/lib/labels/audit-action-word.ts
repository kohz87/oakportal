// Past-tense verbs the audit keys end in, and the present-tense word the mockup's pills show for them.
const PRESENT: Record<string, string> = {
  UPDATED: "UPDATE",
  CREATED: "CREATE",
  UPLOADED: "UPLOAD",
  EXTRACTED: "EXTRACT",
  ADDED: "ADD",
  REMOVED: "REMOVE",
  DELETED: "DELETE",
  LINKED: "LINK",
  UNLINKED: "UNLINK",
  MERGED: "MERGE",
  SAVED: "SAVE",
  RECORDED: "RECORD",
  ENDED: "END",
  RESTORED: "RESTORE",
  ASSIGNED: "ASSIGN",
  GENERATED: "GENERATE",
};

// The one-word upper-case verb the audit pills show (mockup: UPDATE, CREATE, SENT, SIGNED, VIEW): the last word of
// the action key, in the present tense where the mockup uses it, so COMPANY_OFFICER_ADDED reads ADD and SENT stays SENT.
export function auditActionWord(action: string): string {
  const words = action.split("_").filter(Boolean);
  const word = (words[words.length - 1] ?? action).toUpperCase();
  return PRESENT[word] ?? word;
}
