import type { FormStatus } from "@/generated/prisma/enums";
import { FORM_STATUS_LABEL } from "@/app/(staff)/documents/forms/_lib/form-status-tone";
import { formatDate } from "@/lib/time/format";

// A form's name, status and last change, as one line in the stage's form picker.
export function formChoiceLabel(form: { label: string; status: FormStatus; updatedAt: Date }): string {
  return form.label + " · " + FORM_STATUS_LABEL[form.status] + " · updated " + formatDate(form.updatedAt);
}
