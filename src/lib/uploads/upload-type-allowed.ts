// Whether a file's real type is one the question takes. A null list means the five default types only; otherwise the type or one
// of its aliases must be in the list. The HEIC group is one type, so HEIF and the sequence forms count as HEIC.
import { FORM_UPLOAD_TYPES } from "./form-upload-types";

export function uploadTypeAllowed(type: string, allowed: readonly string[] | null): boolean {
  const group = FORM_UPLOAD_TYPES.find((entry) => entry.mime === type || entry.aliases.includes(type));
  if (!group) return false;
  if (allowed === null) return group.byDefault;
  return allowed.some((entry) => entry === group.mime || group.aliases.includes(entry));
}
