import type { FakeHandler, FakeReply, FakeRoute, RecordedRequest } from "./fake-graph-types";
import { fakeReplyResponse } from "./fake-reply-response";
import { matchFakeRoute } from "./match-fake-route";
import { recordFakeRequest } from "./record-fake-request";

export interface FakeGraph {
  /** Stands in for globalThis.fetch: vi.stubGlobal("fetch", fake.fetch). */
  fetch: typeof fetch;
  /** Every request, in order, including the token ones and the ones a redirect led to. */
  requests: RecordedRequest[];
  /** The requests nobody scripted. They were refused (the fetch rejected); expectAllScripted() fails the test when there is one. */
  unscripted: RecordedRequest[];
  /** Answers a method and path. Later routes win over earlier ones that match the same request. */
  on(method: string, pattern: string, handler: FakeHandler): FakeGraph;
  /** What the token endpoint answers (default: a token that lasts an hour). */
  tokenReply: FakeReply;
  /** The recorded requests for one method and path pattern. */
  calls(method: string, pattern: string): RecordedRequest[];
  /** The hosts that were sent a client_secret, each once. A correct client lists only login.microsoftonline.com. */
  secretHosts(): string[];
  /** Throws when a request was not scripted. Call it in afterEach, so unscripted calls cannot hide behind code that catches errors. */
  expectAllScripted(): void;
}

const REDIRECTS = [301, 302, 303, 307, 308];

// A stand-in for Microsoft Graph and the sign-in server, for tests (nothing touches the network). It answers from scripted routes, records every request
// so a test can assert headers and bodies, and, like fetch, follows a redirect unless the call says "manual" or "error". A request nobody
// scripted is recorded in unscripted and rejected. A deliberate network failure is a reply of networkError().
export function createFakeGraph(): FakeGraph {
  const routes: FakeRoute[] = [];
  const requests: RecordedRequest[] = [];
  const unscripted: RecordedRequest[] = [];

  function answer(request: RecordedRequest): FakeReply {
    if (request.kind === "token") return fake.tokenReply;
    const route = routes.find((r) => r.method === request.method && matchFakeRoute(r.pattern, request.path));
    if (!route) {
      unscripted.push(request);
      throw new Error("FakeGraph: no route for " + request.method + " " + request.path);
    }
    const handler: FakeHandler = route.handler;
    const reply = typeof handler === "function" ? handler(request) : Array.isArray(handler) ? (handler[Math.min(route.used, handler.length - 1)] as FakeReply) : (handler as FakeReply);
    route.used++;
    return reply;
  }

  const fake: FakeGraph = {
    requests,
    unscripted,
    tokenReply: { json: { access_token: "fake-token-1", expires_in: 3600, token_type: "Bearer" } },
    on(method, pattern, handler) {
      routes.unshift({ method: method.toUpperCase(), pattern, handler, used: 0 });
      return fake;
    },
    calls(method, pattern) {
      return requests.filter((request) => request.method === method.toUpperCase() && matchFakeRoute(pattern, request.path));
    },
    secretHosts() {
      return [...new Set(requests.filter((request) => request.sentSecret).map((request) => new URL(request.url).host))];
    },
    expectAllScripted() {
      if (unscripted.length > 0) {
        throw new Error("FakeGraph: requests nobody scripted: " + unscripted.map((request) => request.method + " " + request.url).join(", "));
      }
    },
    fetch: async (input, init) => {
      let current: { input: string | URL | Request; init: RequestInit | undefined } = { input, init };
      for (let hops = 0; ; hops++) {
        const request = recordFakeRequest(current.input, current.init);
        requests.push(request);
        const reply = answer(request);
        if (reply.networkError) throw new TypeError("fetch failed");
        const location = reply.headers?.Location ?? reply.headers?.location;
        const mode = current.init?.redirect ?? "follow";
        if (!REDIRECTS.includes(reply.status ?? 200) || location === undefined || mode === "manual") return fakeReplyResponse(reply);
        if (mode === "error") throw new TypeError("fetch failed: redirect");
        if (hops >= 20) throw new TypeError("fetch failed: too many redirects");
        // 307 and 308 repeat the call with its body; the others become a GET without one.
        const keep = reply.status === 307 || reply.status === 308;
        current = { input: new URL(location, request.url).href, init: keep ? { ...current.init } : { headers: current.init?.headers, redirect: current.init?.redirect } };
      }
    },
  };
  return fake;
}
