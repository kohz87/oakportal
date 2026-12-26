// The server no longer has this draft: discarding it once more is as good as done.
export function isDraftGone(result: { error: string }): boolean {
  return result.error === "Draft not found.";
}
