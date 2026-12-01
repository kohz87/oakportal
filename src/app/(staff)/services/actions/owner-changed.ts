import { formText } from "../../_shared/form-text";

// True when the Edit service form carried an Owner field and it now differs from the owner the form opened with.
export function ownerChanged(formData: FormData): boolean {
  return formData.has("owner") && (formText(formData, "owner") ?? null) !== (formText(formData, "currentOwner") ?? null);
}
