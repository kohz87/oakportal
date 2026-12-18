// The server no longer has this draft: it was deleted elsewhere, or the batch it held was started and the reply was lost.
export function isDraftGone(result: { error: string }): boolean {
  return result.error === "Draft not found.";
}
