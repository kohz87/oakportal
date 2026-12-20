const REFUSED_TYPES: readonly string[] = ["FILE_UPLOAD", "SIGNATURE", "COMPANY_NAME_CHECK"];

// The question types Oakcloud refused inside a repeating section: an upload, a signature and a name check. A hidden question
// is not answered there either (isRepeatUnsupported), but it is no problem to leave one in, so the builder does not warn about it.
export function isRefusedInSection(type: string): boolean {
  return REFUSED_TYPES.includes(type);
}
