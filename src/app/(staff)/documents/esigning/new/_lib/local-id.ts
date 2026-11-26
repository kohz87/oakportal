// A temporary id for a signer or copy recipient that has not been saved yet. Saving replaces it with the real id.
export function localId(): string {
  return "new-" + Math.random().toString(36).slice(2, 10);
}
