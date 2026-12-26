// Another window of the same person saved this draft since this one read it, so this one may not write over it.
export function isDraftChanged(result: { error: string }): boolean {
  return result.error.startsWith("This draft was changed in another window.");
}
