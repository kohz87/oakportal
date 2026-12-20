// Folds a stored list of allowed file types into the types Oakportal can check and the rest. An alias ("image/jpg", "image/heif")
// becomes its real type, "image/*" becomes png, jpeg and heic, and anything Oakportal cannot sniff (video, text, zip) is listed
// as other so it can be kept as stored. Each list is in first-seen order without repeats.
import { FORM_UPLOAD_TYPES } from "./form-upload-types";

const IMAGE_GROUP = ["image/png", "image/jpeg", "image/heic"];

export function foldMimeTypes(stored: readonly unknown[]): { known: string[]; other: string[] } {
  const known: string[] = [];
  const other: string[] = [];
  for (const entry of stored) {
    if (typeof entry !== "string") continue;
    const lower = entry.trim().toLowerCase();
    if (lower === "") continue;
    const wanted = lower === "image/*" ? IMAGE_GROUP : [lower];
    for (const mime of wanted) {
      const type = FORM_UPLOAD_TYPES.find((candidate) => candidate.mime === mime || candidate.aliases.includes(mime));
      const list = type ? known : other;
      const name = type ? type.mime : entry.trim();
      if (!list.includes(name)) list.push(name);
    }
  }
  return { known, other };
}
