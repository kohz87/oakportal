import type { UploadFinancialInput } from "./upload-financial-schema";
import { formText } from "./form-text";

// Reads the upload panel's form data: every "files" entry with bytes, and the options as text. Field names are the panel's.
export async function readFinancialUploadForm(form: FormData): Promise<UploadFinancialInput> {
  const picked = form.getAll("files").filter((value): value is File => value instanceof File && value.size > 0);
  const files = await Promise.all(
    picked.map(async (file) => ({ name: file.name, type: file.type, bytes: new Uint8Array(await file.arrayBuffer()) })),
  );
  return {
    files,
    companyId: formText(form, "companyId"),
    contactId: formText(form, "contactId"),
    // The upload schema checks the category against the enum before any use.
    category: formText(form, "category") as UploadFinancialInput["category"],
    // Anything but an explicit AI or automatic choice is "no AI".
    aiMode: formText(form, "aiMode") === "AI" ? "AI" : formText(form, "aiMode") === "AUTO" ? "AUTO" : "NONE",
    model: formText(form, "model"),
    additionalContext: formText(form, "additionalContext"),
    mergeIntoOne: form.get("mergeIntoOne") === "on" || form.get("mergeIntoOne") === "true",
  };
}
