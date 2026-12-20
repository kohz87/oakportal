import type { FormSettings } from "@/lib/forms/settings/form-settings";

export type FormAccessState = "open" | "closed" | "hidden";

export interface FormAccessInput {
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  deleted: boolean;
  settings: FormSettings;
}

// Unpublished (draft) and deleted forms do not exist publicly (404). Archived, paused or past its closing time shows the
// closed card. Only an open form takes answers.
export function formAccessState(input: FormAccessInput, now: Date): FormAccessState {
  if (input.deleted || input.status === "DRAFT") return "hidden";
  if (input.status === "ARCHIVED") return "closed";
  if (!input.settings.acceptingResponses) return "closed";
  if (input.settings.closesAt && input.settings.closesAt.getTime() <= now.getTime()) return "closed";
  return "open";
}
