let pending: File | null = null;

// A PDF dropped on the e-signing list is held here (in this browser tab) until the New envelope wizard opens and takes it.
// Pass the new file to store it, or null to take it: the function returns what was held before and holds the new value.
export function exchangePendingUpload(next: File | null): File | null {
  const previous = pending;
  pending = next;
  return previous;
}
