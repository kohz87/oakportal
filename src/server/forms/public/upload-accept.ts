// The accept attribute of a file control: the five default extensions, or the extensions of the types a question allows.
import { FORM_UPLOAD_TYPES } from "@/lib/uploads/form-upload-types";

export function uploadAccept(types: readonly string[] | null): string {
  if (types === null) return ".pdf,.png,.jpg,.jpeg,.docx,.xlsx";
  return FORM_UPLOAD_TYPES.filter((type) => types.includes(type.mime))
    .flatMap((type) => type.extensions)
    .join(",");
}
