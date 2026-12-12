const GENERIC = "Something went wrong while making the files. The details are in the server log.";

// Turns the stored failure of a completion run into a line a person can act on. The stored text can name a file and
// carry internal detail (paths, error codes), so only the known messages are shown; anything else gets the generic line.
export function completionFailureReason(error: string | null): string {
  if (error === null) return GENERIC;
  const changed = /^SOURCE_DIGEST_MISMATCH: (.+) has changed since/.exec(error);
  if (changed) return changed[1] + " has changed since it was added to the envelope.";
  if (/^The file for .+ is missing\.$/.test(error)) return error;
  if (error === "Only PDF documents can be signed.") return "One of the documents is not a PDF.";
  return GENERIC;
}
