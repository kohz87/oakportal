import { GRAPH_TIMEOUT_MS } from "./graph-constants";
import { fetchWithRetry, type RetryOptions } from "./fetch-with-retry";
import { GraphError } from "./graph-error";
import { graphErrorCodeOf } from "./graph-error-code-of";
import { parseUploadUrl } from "./parse-upload-url";

// Where an upload session stands: the first byte it still expects, or null when the session is gone (404: the whole upload starts over). No token.
// https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession ("Resume an in-progress upload": GET the uploadUrl, nextExpectedRanges)
export async function getUploadStatus(uploadUrl: string, options: RetryOptions = {}): Promise<{ nextStart: number } | null> {
  const parsed = parseUploadUrl(uploadUrl);
  const res = await fetchWithRetry(() => fetch(parsed.href, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(options.timeoutMs ?? GRAPH_TIMEOUT_MS) }), { ...options, method: "GET" });
  if (res.status === 404) {
    await res.body?.cancel().catch(() => undefined);
    return null;
  }
  if (!res.ok) throw new GraphError(res.status, undefined, await graphErrorCodeOf(res));
  const json = (await res.json().catch(() => null)) as { nextExpectedRanges?: unknown } | null;
  const first = Array.isArray(json?.nextExpectedRanges) ? String(json.nextExpectedRanges[0] ?? "") : "";
  const start = /^(\d+)(?:-\d*)?$/.exec(first)?.[1];
  if (start === undefined) throw new GraphError(502, "Microsoft Graph gave no range for the upload.");
  return { nextStart: Number(start) };
}
