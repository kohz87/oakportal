import { matchFakeRoute } from "./match-fake-route";
import { readFakeBody } from "./read-fake-body";
import type { RecordedRequest } from "./fake-graph-types";

const GRAPH_PREFIX = "https://graph.microsoft.com/v1.0";

// Turns the arguments of one fetch call into what the fake records.
export function recordFakeRequest(input: string | URL | Request, init: RequestInit | undefined): RecordedRequest {
  const url = new URL(input instanceof Request ? input.url : String(input));
  const headers: Record<string, string> = {};
  new Headers(init?.headers).forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });
  const isGraph = (url.origin + url.pathname).startsWith(GRAPH_PREFIX + "/");
  const isToken = url.origin === "https://login.microsoftonline.com" && matchFakeRoute("/:tenant/oauth2/v2.0/token", url.pathname);
  const path = decodeURIComponent(isGraph ? url.pathname.slice("/v1.0".length) : isToken ? url.pathname : url.origin + url.pathname);
  return {
    kind: isToken ? "token" : isGraph ? "graph" : "other",
    method: (init?.method ?? "GET").toUpperCase(),
    path,
    url: url.href,
    query: url.searchParams,
    headers,
    ...readFakeBody(init),
  };
}
