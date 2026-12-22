// Whether an ID number's owner is nobody's record: somebody typed the number for this document.
export function isTypedIdKey(idKey: string): boolean {
  return idKey.startsWith("typed:");
}
