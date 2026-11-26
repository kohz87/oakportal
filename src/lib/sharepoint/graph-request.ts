import { GRAPH_BASE_URL, GRAPH_TIMEOUT_MS } from "./graph-constants";
import { GraphError } from "./graph-error";

export interface GraphRequestInit {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** A Uint8Array is sent as it is; anything else as JSON. */
  body?: unknown;
  contentType?: string;
  /** Statuses returned to the caller instead of thrown, such as 404 or 409. */
  allowStatus?: readonly number[];
}

// One authorised call to Graph. The path starts with "/" (relative to v1.0) or is an absolute Graph URL, such as a nextLink.
export async function graphRequest(token: string, path: string, init: GraphRequestInit = {}): Promise<Response> {
  const url = path.startsWith("https://") ? path : GRAPH_BASE_URL + path;
  const headers: Record<string, string> = { Authorization: "Bearer " + token, Accept: "application/json" };
  let body: BodyInit | undefined;
  if (init.body instanceof Uint8Array) {
    body = new Uint8Array(init.body);
    headers["Content-Type"] = init.contentType ?? "application/octet-stream";
  } else if (init.body !== undefined) {
    body = JSON.stringify(init.body);
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers,
    body,
    signal: AbortSignal.timeout(GRAPH_TIMEOUT_MS),
  });
  if (!res.ok && !(init.allowStatus ?? []).includes(res.status)) {
    throw new GraphError(res.status);
  }
  return res;
}
