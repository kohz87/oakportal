import { AppError, ConflictError } from "@/lib/errors";

// Why a company's envelope did not go out, for the page to offer what helps (send-actions.ts). blank: a document still has a blank. gone: a draft is in the recycle bin.
// purged: it is deleted for good. file: its stored PDF cannot be opened. unfinished: something else keeps it from being finalised. places: a place to sign that nobody is
// named for. word: nobody said whether a Word document is signed. emails: an email is missing or wrong. discarded: the envelope was thrown away in e-signing.
export const SEND_STOP_REASONS = ["blank", "gone", "purged", "file", "unfinished", "places", "word", "emails", "discarded"] as const;
export type SendStopReason = (typeof SEND_STOP_REASONS)[number];
// documentIds: the documents it is about.
export type SendStopped = { reason: SendStopReason; documentIds: string[] };

// A stop somebody can do something about. Nothing was finalised when it is thrown.
export class SendStop extends ConflictError {
  readonly stop: SendStopped;

  constructor(reason: SendStopReason, message: string, documentIds: string[] = []) {
    super(message);
    this.stop = { reason, documentIds };
  }

  // Runs a check whose refusal is such a stop. A fault of the app itself stays one.
  static async of<T>(reason: SendStopReason, documentIds: string[], check: () => T | Promise<T>): Promise<T> {
    try {
      return await check();
    } catch (err) {
      if (!(err instanceof AppError) || err instanceof SendStop) throw err;
      throw new SendStop(reason, err.message, documentIds);
    }
  }
}
