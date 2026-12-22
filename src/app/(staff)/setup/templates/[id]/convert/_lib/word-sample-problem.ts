import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import type { WordTemplateState } from "@/server/templates/find-word-template-states";

// Why a Word template cannot be shown filled in for the sample company, or null. undefined: the template is no longer there.
export function wordSampleProblem(state: Pick<WordTemplateState, "fileState" | "needs" | "needsAgreement"> | undefined): string | null {
  if (!state) return "The Word template has been archived.";
  if (state.fileState !== "ready") return state.fileState === "missing" ? WORD_TEMPLATE_REFUSAL : WORD_TEMPLATE_MISMATCH;
  if (state.needsAgreement) return "This Word template is made for an agreement, so it can't be shown for the sample company.";
  return state.needs.length > 0 ? "This Word template uses " + state.needs.join(" and ") + ", which Oakportal can't fill in yet." : null;
}
