import type { WizardTemplate } from "./wizard-types";

// Whether a saved draft that is opened keeps this template: one that can be used, and one whose Word file the disk did not give just now. That file is not lost, so what was filled in for it stays, and
// opening its document says to try again in a moment.
export function draftKeeps(template: Pick<WizardTemplate, "wordFileMissing" | "wordFileState" | "wordNeeds">): boolean {
  return !template.wordNeeds?.length && (!template.wordFileMissing || template.wordFileState === "unread");
}
