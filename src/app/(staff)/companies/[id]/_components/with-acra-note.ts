// A date with ACRA's differing date beside it, in brackets; the date alone when there is no note.
export function withAcraNote(date: string, note: string): string {
  return note ? date + " (" + note + ")" : date;
}
