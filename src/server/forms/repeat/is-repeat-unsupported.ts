const REPEAT_UNSUPPORTED_TYPES: readonly string[] = [
  "FILE_UPLOAD",
  "SIGNATURE",
  "COMPANY_NAME_CHECK",
  "HIDDEN",
];

// Question types that cannot be answered inside a repeating section. Static types are handled via isStaticField.
export function isRepeatUnsupported(type: string): boolean {
  return REPEAT_UNSUPPORTED_TYPES.includes(type);
}
