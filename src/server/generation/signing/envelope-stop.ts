import { AppError, ConflictError } from "@/lib/errors";

// Why a company's envelope was not made, for the page to offer what helps (envelope-actions.ts). blank: a document still has a blank. gone: a draft is in the recycle bin.
// purged: it is deleted for good. file: its stored PDF cannot be opened. unfinished: something else keeps it from being finalised. crowded: more people than one envelope holds. discarded: the envelope was thrown away in e-signing. cancelled: the agreement a document was made for is cancelled since.
export const ENVELOPE_STOP_REASONS = ["blank", "gone", "purged", "file", "unfinished", "crowded", "discarded", "cancelled"] as const;
export type EnvelopeStopReason = (typeof ENVELOPE_STOP_REASONS)[number];
// documentIds: the documents it is about.
export type EnvelopeStopped = { reason: EnvelopeStopReason; documentIds: string[] };

// A stop somebody can do something about. Unless it says otherwise (finaliseDrafts), nothing was finalised when it is thrown.
export class EnvelopeStop extends ConflictError {
  readonly stop: EnvelopeStopped;

  constructor(reason: EnvelopeStopReason, message: string, documentIds: string[] = []) {
    super(message);
    this.stop = { reason, documentIds };
  }

  // Runs a check whose refusal is such a stop. A fault of the app itself stays one.
  static async of<T>(reason: EnvelopeStopReason, documentIds: string[], check: () => T | Promise<T>): Promise<T> {
    try {
      return await check();
    } catch (err) {
      if (!(err instanceof AppError) || err instanceof EnvelopeStop) throw err;
      throw new EnvelopeStop(reason, err.message, documentIds);
    }
  }
}
