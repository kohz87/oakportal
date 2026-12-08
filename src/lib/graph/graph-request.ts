import { GRAPH_TIMEOUT_MS } from "./graph-constants";
import { fetchWithRetry, type RetryOptions } from "./fetch-with-retry";
import { forgetGraphToken } from "./forget-graph-token";
import { graphErrorCodeOf } from "./graph-error-code-of";
import { GraphError } from "./graph-error";
import { graphUrlOf } from "./graph-url-of";

export interface GraphRequestInit extends RetryOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** A Uint8Array is sent as it is; anything else as JSON. */
  body?: unknown;
  contentType?: string;
  /** Extra headers, such as Prefer. Authorization cannot be set here. */
  headers?: Record<string, string>;
  /** Statuses returned to the caller instead of thrown, such as 404 or 409. */
  allowStatus?: readonly number[];
}

// One authorised call to Graph. The path starts with "/" (relative to v1.0) or is an absolute Graph address, such as a nextLink; any
// other address is refused before a request is made. Redirects are not followed (the token must not travel); a 302 can be read with
// allowStatus. A failure becomes a GraphError with the status and Graph's error code, never the token.
export async function graphRequest(token: string, path: string, init: GraphRequestInit = {}): Promise<Response> {
  const url = graphUrlOf(path);
  const headers: Record<string, string> = { Accept: "application/json", ...init.headers, Authorization: "Bearer " + token };
  let body: BodyInit | undefined;
  if (init.body instanceof Uint8Array) {
    body = new Uint8Array(init.body);
    headers["Content-Type"] = init.contentType ?? "application/octet-stream";
  } else if (init.body !== undefined) {
    body = JSON.stringify(init.body);
    headers["Content-Type"] = "application/json";
  }
  const res = await fetchWithRetry(
    () => fetch(url, { method: init.method ?? "GET", headers, body, redirect: "manual", signal: AbortSignal.timeout(init.timeoutMs ?? GRAPH_TIMEOUT_MS) }),
    { ...init, method: init.method ?? "GET" },
  );
  // A 401 means the token is no longer accepted (revoked, or issued before a permission change): the next call must ask for a new one.
  if (res.status === 401) forgetGraphToken(token);
  if (!res.ok && !(init.allowStatus ?? []).includes(res.status)) {
    throw new GraphError(res.status, undefined, await graphErrorCodeOf(res));
  }
  return res;
}
