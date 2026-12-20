// The cleaned technical detail of a failure, for the server log only (never saved or shown). A URL is replaced (a presigned link
// carries credentials) and so is the API key, if it shows up in a message. The text a person sees is acraSyncFailureMessage.
export function acraSyncErrorText(err: unknown, apiKey: string | null): string {
  const source = err instanceof Error && err.cause ? err.cause : err;
  let text = (source instanceof Error ? source.message : String(source)).replace(/https?:\/\/\S+/gi, "[link]");
  if (apiKey) text = text.split(apiKey).join("[key]");
  text = text.trim().slice(0, 500);
  return text || "unknown error";
}
