import { revalidatePath } from "next/cache";

// Refreshes the forms list and, when given, one form's pages after a change.
export function revalidateForms(formId: string | null): void {
  revalidatePath("/documents/forms");
  if (formId) revalidatePath("/documents/forms/" + formId, "layout");
}
