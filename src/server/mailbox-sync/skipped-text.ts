// The note kept (and shown in the status line) when a round finished but left out emails it could not save.
export function skippedText(skipped: number): string {
  return skipped === 1 ? "1 email could not be saved and was left out." : skipped + " emails could not be saved and were left out.";
}
