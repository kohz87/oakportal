// The reference a person quotes for a response: the last 8 characters of its id, in upper case (the whole id when it is shorter).
export function responseReference(id: string): string {
  return id.slice(-8).toUpperCase();
}
