export type UploadRefusalReason = "magic" | "oakportal-backup" | "too-large" | "empty" | "stream";

// Thrown by the upload guard while the body streams. Its message is fixed text, never file content.
export class UploadRefusedError extends Error {
  readonly reason: UploadRefusalReason;

  constructor(reason: UploadRefusalReason) {
    super("Upload refused: " + reason);
    this.name = "UploadRefusedError";
    this.reason = reason;
  }
}
