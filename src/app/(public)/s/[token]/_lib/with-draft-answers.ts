import type { DraftAnswers } from "@/server/esigning/public/load-draft-answers";
import type { SigningAnswers } from "./signing-model";

// The answers as the server holds them: the page's starting values with the signer's saved draft over them. Only fields that
// are on this page are taken from the draft.
export function withDraftAnswers(initial: SigningAnswers, draft: DraftAnswers | null | undefined): SigningAnswers {
  if (!draft) return initial;
  const fields = { ...initial.fields };
  for (const id of Object.keys(fields)) {
    const value = draft.fields[id];
    if (value !== undefined) fields[id] = value;
  }
  return { fields, signature: draft.signature, initials: draft.initials };
}
