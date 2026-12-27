import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { wordFileHint } from "@/lib/templates/word-file-hint";
import type { WizardTemplate } from "./wizard-types";

// Why a template cannot be added to the batch, in words, or null when it can.
export function templateAttention({ wordFileMissing, wordFileState = null, wordNeeds = [] }: Pick<WizardTemplate, "wordFileMissing" | "wordFileState" | "wordNeeds">): string | null {
  return wordFileMissing ? wordFileHint(wordFileState) : wordNeeds.length > 0 ? wordTemplateNeedsText(wordNeeds) : null;
}
