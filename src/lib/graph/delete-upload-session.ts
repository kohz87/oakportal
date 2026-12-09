import { GRAPH_TIMEOUT_MS } from "./graph-constants";
import { fetchWithRetry, type RetryOptions } from "./fetch-with-retry";
import { parseUploadUrl } from "./parse-upload-url";

// Cancels an upload session that will not be finished, so the temporary file is cleaned up. Best effort: it never throws (the session also expires
// by itself). No token.
// https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession ("Cancel the upload session": DELETE the uploadUrl, 204)
export async function deleteUploadSession(uploadUrl: string, options: RetryOptions = {}): Promise<void> {
  try {
    const parsed = parseUploadUrl(uploadUrl);
    const res = await fetchWithRetry(() => fetch(parsed.href, { method: "DELETE", redirect: "manual", signal: AbortSignal.timeout(options.timeoutMs ?? GRAPH_TIMEOUT_MS) }), { ...options, method: "DELETE" });
    await res.body?.cancel().catch(() => undefined);
  } catch {
    // Nothing to do: the session runs out on its own.
  }
}
