// A failure of the sync with a fixed plain message. The message is what gets saved as lastError and shown on the ACRA page; the
// technical detail stays in the cause, and only the server log reads it.
export class AcraSyncError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AcraSyncError";
  }
}
