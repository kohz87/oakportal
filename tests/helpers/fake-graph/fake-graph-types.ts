// Types of the fake Graph. See docs/codemap/tests-scripts.md (tests/helpers/fake-graph) for how a test uses it.

export type FakeMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** One request the code under test made, as the fake saw it. */
export interface RecordedRequest {
  kind: "token" | "graph" | "other";
  method: string;
  /** The address without its query, decoded: "/users/office@firm.example/messages". Graph paths lose the https://graph.microsoft.com/v1.0 part. */
  path: string;
  /** The full address as called. */
  url: string;
  query: URLSearchParams;
  /** Header names are lower case. */
  headers: Record<string, string>;
  /** The JSON body parsed, or the text. A token request's client_secret is replaced by "[redacted]". */
  body: unknown;
  /** True when the body carried a client_secret (the body above shows it redacted). */
  sentSecret: boolean;
  /** Raw bytes of a binary body (an upload fragment), else null. */
  bytes: Uint8Array | null;
}

/** What a route answers. A body is JSON (json) or text. */
export interface FakeReply {
  status?: number;
  json?: unknown;
  text?: string;
  headers?: Record<string, string>;
  /** The fetch fails as a lost connection does (it rejects). Use networkError(). */
  networkError?: true;
}

/** A fixed reply, a function of the request, or a list used in order (the last one repeats). */
export type FakeHandler = FakeReply | ((request: RecordedRequest) => FakeReply) | readonly FakeReply[];

export interface FakeRoute {
  method: string;
  /** "/users/:mailbox/messages" (":name" matches one segment, "*" any rest) or a full https address. */
  pattern: string;
  handler: FakeHandler;
  used: number;
}
