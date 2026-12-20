// Whether a posted form carries a file (a file input left empty arrives as a zero-byte file and does not count).
export function formHasFile(form: FormData): boolean {
  for (const [, value] of form.entries()) if (value instanceof File && value.size > 0) return true;
  return false;
}
