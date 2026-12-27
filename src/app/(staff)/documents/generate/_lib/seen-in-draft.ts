import { ownValue } from "@/lib/own-value";
import { hasAnswer } from "@/server/generation/drafts/has-answer";
import type { WizardState } from "./wizard-types";

// The documents of a saved draft that somebody opened: those it has a trace of (documentTrace), and those with an answer of their own. Of these alone nobody can tell whether something changed since: they have
// an empty trace. An answer all documents shared opens none, and neither does the agreement, which the page chooses itself.
export function seenInDraft({ seen = {}, own = {} }: Partial<Pick<WizardState, "seen" | "own">>): WizardState["seen"] {
  return Object.entries(own).reduce((all, [companyId, list]) => {
    const answered = Object.entries(list).filter(([templateId, answers]) => ownValue(ownValue(all, companyId), templateId) === undefined && hasAnswer({ ...answers, agreementId: undefined }));
    return answered.length === 0 ? all : { ...all, [companyId]: { ...Object.fromEntries(answered.map(([templateId]) => [templateId, ""])), ...ownValue(all, companyId) } };
  }, seen);
}
