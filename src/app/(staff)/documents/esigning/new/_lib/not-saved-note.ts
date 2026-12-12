// What is said when the person was added but the Contacts save failed. The server's reason follows, without its advice to
// try again: the person is already on the envelope.
export function notSavedNote(reason?: string): string {
  const why = reason?.replace(/\s*Try again\./, "");
  return ["Added to this envelope, but not saved to Contacts.", why].filter(Boolean).join(" ");
}
