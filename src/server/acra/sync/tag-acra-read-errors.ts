import { ACRA_MESSAGES } from "./acra-sync-messages";
import { toAcraSyncError } from "./to-acra-sync-error";

// Passes a download body through unchanged, except that a failed read (a dropped connection) is raised as the download failure, or the
// timeout when the download was stopped. The CSV parser then only raises its own errors, which are format errors.
export function tagAcraReadErrors(source: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const reader = source.getReader();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (err) {
        controller.error(toAcraSyncError(err, ACRA_MESSAGES.download));
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
}
