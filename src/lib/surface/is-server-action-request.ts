const SERVER_ACTION_HEADER = "next-action";
const RSC_CONTENT_TYPE = "text/x-component";

// True when a request is a Next.js server action call or an RSC payload request.
// Header names are case-insensitive; the content type is compared by its media type only.
export function isServerActionRequest(headers: Headers): boolean {
  if (headers.has(SERVER_ACTION_HEADER)) return true;
  const mediaType = (headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  return mediaType === RSC_CONTENT_TYPE;
}
