import type { PillTone } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";

export const FORM_STATUS_LABEL: Record<FormStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

// Pill tone for a form status, as in the mockup.
export function formStatusTone(status: FormStatus): PillTone {
  if (status === "PUBLISHED") return "green";
  return "grey";
}
